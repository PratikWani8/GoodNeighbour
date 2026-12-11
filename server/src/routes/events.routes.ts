import { Router } from 'express';
import { z } from 'zod';
import { CommunityEvent, EVENT_CATEGORIES } from '../models/CommunityEvent.js';
import { EventParticipant } from '../models/EventParticipant.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { emitToUser } from '../services/socket.js';

const router = Router();

const createEventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(EVENT_CATEGORIES),
  date: z.string().trim().min(1),
  startTime: z.string().trim().min(1),
  endTime: z.string().trim().min(1),
  capacity: z.number().int().min(1).max(1000).default(25),
  requiredSkills: z.array(z.string().trim()).default([]),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  areaName: z.string().trim().max(120).optional(),
});

const updateEventSchema = createEventSchema.partial().extend({
  status: z.enum(['Upcoming', 'Ongoing', 'Completed', 'Cancelled']).optional(),
});

// POST /api/v1/events
router.post(
  '/',
  authenticate,
  validateBody(createEventSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = req.body as z.infer<typeof createEventSchema>;
      const user = req.user!;

      const event = await CommunityEvent.create({
        title: data.title,
        description: data.description,
        category: data.category,
        organizer: user._id,
        location: {
          type: 'Point',
          coordinates: data.coordinates || user.location.coordinates,
          areaName: data.areaName || user.location.areaName || 'Community Park',
        },
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        capacity: data.capacity,
        requiredSkills: data.requiredSkills,
        participants: [],
        status: 'Upcoming',
      });

      res.status(201).json({ success: true, event });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/events
router.get('/', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { category, status, search, distanceKm } = req.query as Record<string, string>;
    const viewer = req.user!;
    const filter: Record<string, unknown> = {};

    if (category && category !== 'all') filter.category = category;
    if (status && status !== 'all') filter.status = status;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    if (distanceKm && !Number.isNaN(Number(distanceKm))) {
      const radiusMeters = Math.min(Math.max(Number(distanceKm), 0.5), 50) * 1000;
      filter.location = {
        $geoWithin: {
          $centerSphere: [viewer.location.coordinates, radiusMeters / 6378100],
        },
      };
    }

    const events = await CommunityEvent.find(filter)
      .populate('organizer', 'name profileImage')
      .sort({ date: 1, createdAt: -1 })
      .limit(60);

    const enriched = events.map((ev) => {
      const obj = ev.toObject();
      const isRegistered = obj.participants.some(
        (pid) => pid.toString() === viewer._id.toString()
      );
      return {
        ...obj,
        id: obj._id.toString(),
        isRegistered,
        participantCount: obj.participants.length,
        distanceKm: haversineDistanceKm(
          viewer.location.coordinates,
          obj.location.coordinates
        ),
      };
    });

    res.json({ success: true, events: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/events/:id
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const event = await CommunityEvent.findById(req.params.id)
      .populate('organizer', 'name profileImage bio')
      .populate('participants', 'name profileImage skills');

    if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

    const registrations = await EventParticipant.find({
      eventId: event._id,
      status: { $ne: 'Cancelled' },
    }).populate('userId', 'name profileImage skills');

    res.json({ success: true, event, registrations });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/events/:id
router.patch(
  '/:id',
  authenticate,
  validateBody(updateEventSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const event = await CommunityEvent.findById(req.params.id);
      if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

      if (
        event.organizer.toString() !== req.user!._id.toString() &&
        req.user!.role !== 'Admin/Moderator'
      ) {
        throw new ApiError(403, 'Only the organizer can edit this event.', 'FORBIDDEN');
      }

      const updates = req.body as z.infer<typeof updateEventSchema>;
      if (updates.coordinates || updates.areaName) {
        event.location = {
          type: 'Point',
          coordinates: updates.coordinates || event.location.coordinates,
          areaName: updates.areaName || event.location.areaName,
        };
      }
      if (updates.title !== undefined) event.title = updates.title;
      if (updates.description !== undefined) event.description = updates.description;
      if (updates.category !== undefined) event.category = updates.category;
      if (updates.date !== undefined) event.date = updates.date;
      if (updates.startTime !== undefined) event.startTime = updates.startTime;
      if (updates.endTime !== undefined) event.endTime = updates.endTime;
      if (updates.capacity !== undefined) event.capacity = updates.capacity;
      if (updates.requiredSkills !== undefined) event.requiredSkills = updates.requiredSkills;
      if (updates.status !== undefined) event.status = updates.status;

      await event.save();

      for (const pid of event.participants) {
        emitToUser(pid.toString(), 'event:updated', event);
      }

      res.json({ success: true, event });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/events/:id (cancels event)
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const event = await CommunityEvent.findById(req.params.id);
    if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

    if (
      event.organizer.toString() !== req.user!._id.toString() &&
      req.user!.role !== 'Admin/Moderator'
    ) {
      throw new ApiError(403, 'Only the organizer can cancel this event.', 'FORBIDDEN');
    }

    event.status = 'Cancelled';
    await event.save();

    for (const pid of event.participants) {
      await createAndEmitNotification({
        userId: pid,
        type: 'event_reminder',
        title: 'Event cancelled',
        body: `"${event.title}" was cancelled by the organizer.`,
        link: '/app/events',
        relatedId: event._id,
      });
    }

    res.json({ success: true, event });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/events/:id/register
router.post('/:id/register', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const event = await CommunityEvent.findById(req.params.id);
    if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

    if (event.status === 'Cancelled' || event.status === 'Completed') {
      throw new ApiError(400, `Cannot register for a ${event.status} event.`, 'EVENT_CLOSED');
    }

    if (event.participants.some((id) => id.toString() === userId.toString())) {
      throw new ApiError(409, 'You are already registered for this event.', 'ALREADY_REGISTERED');
    }

    // Atomic capacity guard
    const updatedEvent = await CommunityEvent.findOneAndUpdate(
      {
        _id: event._id,
        participants: { $ne: userId },
        $expr: { $lt: [{ $size: '$participants' }, '$capacity'] },
      },
      { $addToSet: { participants: userId } },
      { new: true }
    );

    if (!updatedEvent) {
      throw new ApiError(400, 'Event has reached maximum participant capacity.', 'EVENT_FULL');
    }

    await EventParticipant.findOneAndUpdate(
      { eventId: event._id, userId },
      { $set: { status: 'Registered' } },
      { upsert: true, new: true }
    );

    await createAndEmitNotification({
      userId: event.organizer,
      type: 'event_registered',
      title: 'New event registration',
      body: `${req.user!.name} registered for "${event.title}".`,
      link: '/app/events',
      relatedId: event._id,
    });

    emitToUser(event.organizer.toString(), 'event:updated', updatedEvent);

    res.json({ success: true, event: updatedEvent });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/events/:id/register (cancel registration)
router.delete('/:id/register', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const event = await CommunityEvent.findByIdAndUpdate(
      req.params.id,
      { $pull: { participants: userId } },
      { new: true }
    );
    if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

    await EventParticipant.findOneAndUpdate(
      { eventId: event._id, userId },
      { $set: { status: 'Cancelled' } }
    );

    emitToUser(event.organizer.toString(), 'event:updated', event);
    res.json({ success: true, event });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/events/:id/participants/:userId/attendance
router.patch(
  '/:id/participants/:userId/attendance',
  authenticate,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const event = await CommunityEvent.findById(req.params.id);
      if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

      if (
        event.organizer.toString() !== req.user!._id.toString() &&
        req.user!.role !== 'Admin/Moderator'
      ) {
        throw new ApiError(403, 'Only the organizer can track attendance.', 'FORBIDDEN');
      }

      const { status } = req.body as { status?: 'Registered' | 'Attended' };
      const record = await EventParticipant.findOneAndUpdate(
        { eventId: event._id, userId: req.params.userId },
        { $set: { status: status === 'Attended' ? 'Attended' : 'Registered' } },
        { new: true }
      );
      if (!record) throw new ApiError(404, 'Participant registration not found', 'NOT_FOUND');

      res.json({ success: true, participant: record });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/events/:id/reminders
router.post('/:id/reminders', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const event = await CommunityEvent.findById(req.params.id);
    if (!event) throw new ApiError(404, 'Event not found', 'NOT_FOUND');

    if (
      event.organizer.toString() !== req.user!._id.toString() &&
      req.user!.role !== 'Admin/Moderator'
    ) {
      throw new ApiError(403, 'Only the organizer can send reminders.', 'FORBIDDEN');
    }

    for (const pid of event.participants) {
      await createAndEmitNotification({
        userId: pid,
        type: 'event_reminder',
        title: `Reminder: ${event.title}`,
        body: `Starts on ${event.date} at ${event.startTime} (${event.location.areaName || 'Community Space'}).`,
        link: '/app/events',
        relatedId: event._id,
      });
    }

    await EventParticipant.updateMany(
      { eventId: event._id, status: 'Registered' },
      { $set: { reminderSent: true } }
    );

    res.json({
      success: true,
      sentCount: event.participants.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
