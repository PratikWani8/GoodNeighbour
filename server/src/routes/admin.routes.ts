import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { HelpRequest } from '../models/HelpRequest.js';
import { Resource } from '../models/Resource.js';
import { CommunityEvent } from '../models/CommunityEvent.js';
import { Report } from '../models/Report.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

router.use(authenticate, requireRole('Admin/Moderator'));

const userStatusSchema = z.object({
  accountStatus: z.enum(['active', 'restricted', 'suspended']),
  role: z.enum(['Citizen', 'Volunteer', 'Community Organizer', 'Admin/Moderator']).optional(),
});

const reportActionSchema = z.object({
  status: z.enum(['Open', 'Under Review', 'Resolved', 'Dismissed']),
  moderatorNotes: z.string().max(1000).default(''),
});

// GET /api/v1/admin/overview
router.get('/overview', async (_req, res, next) => {
  try {
    const [usersCount, openReports, requestsCount, resourcesCount, eventsCount] =
      await Promise.all([
        User.countDocuments(),
        Report.countDocuments({ status: { $in: ['Open', 'Under Review'] } }),
        HelpRequest.countDocuments(),
        Resource.countDocuments(),
        CommunityEvent.countDocuments(),
      ]);

    res.json({
      success: true,
      overview: {
        usersCount,
        openReports,
        requestsCount,
        resourcesCount,
        eventsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { search } = req.query as { search?: string };
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const users = await User.find(filter)
      .select('name email role accountStatus verificationStatus location createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/users/:id/status
router.patch(
  '/users/:id/status',
  validateBody(userStatusSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { accountStatus, role } = req.body as z.infer<typeof userStatusSchema>;
      const user = await User.findById(req.params.id);
      if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

      user.accountStatus = accountStatus;
      if (role) user.role = role;
      await user.save();

      await recordAuditLog({
        actorId: req.user!._id,
        action: 'ADMIN_USER_STATUS_UPDATED',
        targetType: 'User',
        targetId: user._id.toString(),
        metadata: { accountStatus, role },
      });

      res.json({ success: true, user });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/admin/reports
router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('reporterId', 'name email')
      .populate('resolvedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, reports });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/reports/:id
router.patch(
  '/reports/:id',
  validateBody(reportActionSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status, moderatorNotes } = req.body as z.infer<typeof reportActionSchema>;
      const report = await Report.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            status,
            moderatorNotes,
            resolvedBy: req.user!._id,
          },
        },
        { new: true }
      );
      if (!report) throw new ApiError(404, 'Report not found', 'NOT_FOUND');

      await recordAuditLog({
        actorId: req.user!._id,
        action: 'ADMIN_REPORT_UPDATED',
        targetType: 'Report',
        targetId: report._id.toString(),
        metadata: { status },
      });

      res.json({ success: true, report });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/admin/moderation-items
router.get('/moderation-items', async (_req, res, next) => {
  try {
    const [requests, resources, events] = await Promise.all([
      HelpRequest.find().populate('createdBy', 'name').sort({ createdAt: -1 }).limit(30),
      Resource.find().populate('owner', 'name').sort({ createdAt: -1 }).limit(30),
      CommunityEvent.find().populate('organizer', 'name').sort({ createdAt: -1 }).limit(30),
    ]);
    res.json({ success: true, requests, resources, events });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/moderation/:entity/:id
router.patch('/moderation/:entity/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { entity, id } = req.params;
    const { status } = req.body as { status?: string };

    let updated: unknown = null;
    if (entity === 'request') {
      updated = await HelpRequest.findByIdAndUpdate(
        id,
        { $set: { status: status || 'Cancelled' } },
        { new: true }
      );
    } else if (entity === 'resource') {
      updated = await Resource.findByIdAndUpdate(
        id,
        { $set: { status: status || 'Unavailable' } },
        { new: true }
      );
    } else if (entity === 'event') {
      updated = await CommunityEvent.findByIdAndUpdate(
        id,
        { $set: { status: status || 'Cancelled' } },
        { new: true }
      );
    } else {
      throw new ApiError(400, 'Invalid moderation entity', 'BAD_REQUEST');
    }

    if (!updated) throw new ApiError(404, 'Item not found', 'NOT_FOUND');

    await recordAuditLog({
      actorId: req.user!._id,
      action: 'ADMIN_CONTENT_MODERATED',
      targetType: String(entity),
      targetId: String(id),
      metadata: { status },
    });

    res.json({ success: true, item: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/audit-logs
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
});

export default router;
