import { Router } from 'express';
import { z } from 'zod';
import { VolunteerApplication } from '../models/VolunteerApplication.js';
import { HelpRequest } from '../models/HelpRequest.js';
import { User } from '../models/User.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { emitToUser } from '../services/socket.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const progressSchema = z.object({
  status: z.enum(['In Progress', 'Completed']),
});

// PATCH /api/v1/applications/:id/accept
// Atomic conditional update prevents concurrent double-acceptance race conditions.
router.patch('/:id/accept', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const application = await VolunteerApplication.findById(req.params.id);
    if (!application) throw new ApiError(404, 'Application not found', 'NOT_FOUND');

    if (application.requesterId.toString() !== req.user!._id.toString()) {
      throw new ApiError(403, 'Only the request owner can accept an application.', 'FORBIDDEN');
    }

    if (application.status !== 'Pending') {
      throw new ApiError(400, `Application is already ${application.status}.`, 'INVALID_STATE');
    }

    // Re-check volunteer availability & active status before final acceptance
    const volunteer = await User.findById(application.volunteerId);
    if (!volunteer || volunteer.accountStatus !== 'active') {
      throw new ApiError(400, 'Selected volunteer account is no longer active.', 'VOLUNTEER_UNAVAILABLE');
    }

    // Atomic update: only transitions if request is still Open or Matching and has no acceptedVolunteer
    const updatedRequest = await HelpRequest.findOneAndUpdate(
      {
        _id: application.requestId,
        status: { $in: ['Open', 'Matching'] },
        acceptedVolunteer: null,
      },
      {
        $set: {
          status: 'Accepted',
          acceptedVolunteer: application.volunteerId,
        },
      },
      { new: true }
    );

    if (!updatedRequest) {
      throw new ApiError(
        409,
        'This help request has already been accepted by another volunteer.',
        'ALREADY_ACCEPTED'
      );
    }

    application.status = 'Accepted';
    await application.save();

    // Decline other pending applications for this single-volunteer request
    const otherApps = await VolunteerApplication.find({
      requestId: application.requestId,
      _id: { $ne: application._id },
      status: 'Pending',
    });

    if (otherApps.length > 0) {
      await VolunteerApplication.updateMany(
        {
          requestId: application.requestId,
          _id: { $ne: application._id },
          status: 'Pending',
        },
        { $set: { status: 'Declined' } }
      );

      for (const other of otherApps) {
        await createAndEmitNotification({
          userId: other.volunteerId,
          type: 'application_declined',
          title: 'Request filled by another neighbour',
          body: `"${updatedRequest.title}" has been matched with another volunteer.`,
          link: '/app/requests',
          relatedId: updatedRequest._id,
        });
      }
    }

    await createAndEmitNotification({
      userId: application.volunteerId,
      type: 'application_accepted',
      title: 'Your help offer was accepted!',
      body: `${req.user!.name} accepted your application for "${updatedRequest.title}".`,
      link: `/app/requests?id=${updatedRequest._id.toString()}`,
      relatedId: updatedRequest._id,
    });

    emitToUser(application.volunteerId.toString(), 'application:accepted', {
      application,
      request: updatedRequest,
    });
    emitToUser(req.user!._id.toString(), 'request:updated', updatedRequest);

    await recordAuditLog({
      actorId: req.user!._id,
      action: 'APPLICATION_ACCEPTED',
      targetType: 'VolunteerApplication',
      targetId: application._id.toString(),
      metadata: { requestId: updatedRequest._id.toString() },
    });

    res.json({
      success: true,
      application,
      request: updatedRequest,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/applications/:id/decline
router.patch('/:id/decline', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const application = await VolunteerApplication.findById(req.params.id);
    if (!application) throw new ApiError(404, 'Application not found', 'NOT_FOUND');

    if (application.requesterId.toString() !== req.user!._id.toString()) {
      throw new ApiError(403, 'Only the request owner can decline applications.', 'FORBIDDEN');
    }

    if (application.status !== 'Pending') {
      throw new ApiError(400, `Application is already ${application.status}.`, 'INVALID_STATE');
    }

    application.status = 'Declined';
    await application.save();

    await createAndEmitNotification({
      userId: application.volunteerId,
      type: 'application_declined',
      title: 'Application update',
      body: `Your volunteer application was declined by the requester.`,
      link: '/app/requests',
      relatedId: application.requestId,
    });

    emitToUser(application.volunteerId.toString(), 'application:declined', application);

    res.json({ success: true, application });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/applications/:id/progress
router.patch(
  '/:id/progress',
  authenticate,
  validateBody(progressSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as z.infer<typeof progressSchema>;
      const application = await VolunteerApplication.findById(req.params.id);
      if (!application) throw new ApiError(404, 'Application not found', 'NOT_FOUND');

      if (application.status !== 'Accepted') {
        throw new ApiError(400, 'Only accepted applications can update assistance progress.', 'INVALID_STATE');
      }

      const actorId = req.user!._id.toString();
      const isParticipant =
        application.requesterId.toString() === actorId ||
        application.volunteerId.toString() === actorId;
      if (!isParticipant) {
        throw new ApiError(403, 'Only request participants can update progress.', 'FORBIDDEN');
      }

      const helpRequest = await HelpRequest.findById(application.requestId);
      if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

      if (status === 'In Progress' && helpRequest.status !== 'Accepted') {
        throw new ApiError(400, 'Request must be Accepted before starting.', 'INVALID_STATE');
      }
      if (status === 'Completed' && !['Accepted', 'In Progress'].includes(helpRequest.status)) {
        throw new ApiError(400, 'Request must be Accepted or In Progress to complete.', 'INVALID_STATE');
      }

      helpRequest.status = status;
      if (status === 'Completed') {
        helpRequest.completedAt = new Date();
      }
      await helpRequest.save();

      const notifyTarget =
        actorId === application.requesterId.toString()
          ? application.volunteerId
          : application.requesterId;

      await createAndEmitNotification({
        userId: notifyTarget,
        type: 'request_status',
        title: `Assistance marked ${status}`,
        body: `"${helpRequest.title}" is now ${status}.`,
        link: `/app/requests?id=${helpRequest._id.toString()}`,
        relatedId: helpRequest._id,
      });

      emitToUser(notifyTarget.toString(), 'request:updated', helpRequest);
      emitToUser(actorId, 'request:updated', helpRequest);

      res.json({ success: true, request: helpRequest });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
