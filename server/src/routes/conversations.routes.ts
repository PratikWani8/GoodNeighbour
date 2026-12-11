import { Router } from 'express';
import { z } from 'zod';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { messageRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { emitToConversation, emitToUser } from '../services/socket.js';

const router = Router();

const createConvoSchema = z.object({
  participantId: z.string().min(1),
  contextType: z.enum(['direct', 'request', 'resource']).default('direct'),
  contextId: z.string().optional(),
  contextTitle: z.string().max(140).optional(),
});

const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

// GET /api/v1/conversations
router.get('/', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name profileImage role location')
      .sort({ lastMessageAt: -1 })
      .limit(50);

    const formatted = conversations.map((c) => {
      const obj = c.toObject();
      const unreadCount = c.unreadCounts?.get(userId.toString()) || 0;
      return {
        ...obj,
        id: obj._id.toString(),
        unreadCount,
      };
    });

    res.json({ success: true, conversations: formatted });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/conversations (create or get existing conversation)
router.post(
  '/',
  authenticate,
  validateBody(createConvoSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { participantId, contextType, contextId, contextTitle } = req.body as z.infer<
        typeof createConvoSchema
      >;
      const user = req.user!;

      if (participantId === user._id.toString()) {
        throw new ApiError(400, 'Cannot start a conversation with yourself.', 'BAD_REQUEST');
      }

      const otherUser = await User.findById(participantId);
      if (!otherUser) throw new ApiError(404, 'Recipient user not found', 'NOT_FOUND');

      if (
        user.blockedUsers.some((id) => id.toString() === participantId) ||
        otherUser.blockedUsers.some((id) => id.toString() === user._id.toString())
      ) {
        throw new ApiError(403, 'Messaging is unavailable between blocked users.', 'USER_BLOCKED');
      }

      const query: Record<string, unknown> = {
        participants: { $all: [user._id, otherUser._id] },
        contextType,
      };
      if (contextId) query.contextId = contextId;

      let conversation = await Conversation.findOne(query).populate(
        'participants',
        'name profileImage role location'
      );

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [user._id, otherUser._id],
          contextType,
          contextId: contextId || null,
          contextTitle: contextTitle || '',
          unreadCounts: {
            [user._id.toString()]: 0,
            [otherUser._id.toString()]: 0,
          },
        });
        conversation = await conversation.populate(
          'participants',
          'name profileImage role location'
        );
      }

      res.status(201).json({ success: true, conversation });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/conversations/:id/messages
router.get('/:id/messages', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: userId,
    });
    if (!conversation) {
      throw new ApiError(403, 'You do not have access to this conversation.', 'FORBIDDEN');
    }

    const messages = await Message.find({ conversationId: conversation._id })
      .populate('senderId', 'name profileImage')
      .sort({ createdAt: 1 })
      .limit(200);

    // Mark unread messages as read for this user
    await Message.updateMany(
      {
        conversationId: conversation._id,
        senderId: { $ne: userId },
        readBy: { $ne: userId },
      },
      { $addToSet: { readBy: userId } }
    );
    conversation.unreadCounts.set(userId.toString(), 0);
    await conversation.save();

    res.json({ success: true, messages });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/conversations/:id/messages
router.post(
  '/:id/messages',
  authenticate,
  messageRateLimiter,
  validateBody(sendMessageSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const sender = req.user!;
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        participants: sender._id,
      });

      if (!conversation) {
        throw new ApiError(403, 'You do not have access to this conversation.', 'FORBIDDEN');
      }

      const recipientId = conversation.participants.find(
        (pid) => pid.toString() !== sender._id.toString()
      );
      if (recipientId) {
        const recipient = await User.findById(recipientId).select('blockedUsers');
        if (
          recipient?.blockedUsers.some((id) => id.toString() === sender._id.toString()) ||
          sender.blockedUsers.some((id) => id.toString() === recipientId.toString())
        ) {
          throw new ApiError(403, 'Cannot message a blocked user.', 'USER_BLOCKED');
        }
      }

      const { content } = req.body as z.infer<typeof sendMessageSchema>;
      const message = await Message.create({
        conversationId: conversation._id,
        senderId: sender._id,
        content,
        readBy: [sender._id],
      });

      const populatedMessage = await message.populate('senderId', 'name profileImage');

      conversation.lastMessageText = content.slice(0, 120);
      conversation.lastMessageAt = new Date();
      if (recipientId) {
        const currentUnread = conversation.unreadCounts.get(recipientId.toString()) || 0;
        conversation.unreadCounts.set(recipientId.toString(), currentUnread + 1);
      }
      await conversation.save();

      // Emit via Socket.IO strictly to authorized conversation room and recipient personal room
      emitToConversation(conversation._id.toString(), 'message:new', populatedMessage);
      if (recipientId) {
        emitToUser(recipientId.toString(), 'message:new', populatedMessage);
        await createAndEmitNotification({
          userId: recipientId,
          type: 'message_new',
          title: `New message from ${sender.name}`,
          body: content.slice(0, 90),
          link: `/app/messages?id=${conversation._id.toString()}`,
          relatedId: conversation._id,
        });
      }

      res.status(201).json({ success: true, message: populatedMessage });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
