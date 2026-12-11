import { Router } from 'express';
import { z } from 'zod';
import { Report } from '../models/Report.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const createReportSchema = z.object({
  targetType: z.enum(['User', 'HelpRequest', 'Resource', 'CommunityEvent', 'Message']),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3).max(140),
  details: z.string().trim().max(1500).default(''),
});

// POST /api/v1/reports
router.post(
  '/',
  authenticate,
  validateBody(createReportSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = req.body as z.infer<typeof createReportSchema>;
      const report = await Report.create({
        reporterId: req.user!._id,
        targetType: data.targetType,
        targetId: data.targetId,
        reason: data.reason,
        details: data.details,
        status: 'Open',
      });

      await recordAuditLog({
        actorId: req.user!._id,
        action: 'SAFETY_REPORT_SUBMITTED',
        targetType: data.targetType,
        targetId: data.targetId,
        metadata: { reason: data.reason },
      });

      res.status(201).json({ success: true, report });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/reports/mine
router.get('/mine', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const reports = await Report.find({ reporterId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ success: true, reports });
  } catch (err) {
    next(err);
  }
});

export default router;
