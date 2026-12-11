import { Router } from 'express';
import { Notification } from '../models/Notification.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { ApiError } from '../utils/apiError.js';

const router = Router();

// GET /api/v1/notifications
router.get('/', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ userId, read: false });

    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    await Notification.updateMany(
      { userId: req.user!._id, read: false },
      { $set: { read: true } }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      { $set: { read: true } },
      { new: true }
    );

    if (!notification) {
      throw new ApiError(404, 'Notification not found', 'NOT_FOUND');
    }

    res.json({ success: true, notification });
  } catch (err) {
    next(err);
  }
});

export default router;
