import { Router } from 'express';
import { z } from 'zod';
import { HelpRequest, HELP_CATEGORIES } from '../models/HelpRequest.js';
import { VolunteerApplication } from '../models/VolunteerApplication.js';
import { User } from '../models/User.js';
import { Review } from '../models/Review.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { approximateCoordinates, haversineDistanceKm } from '../utils/geo.js';
import { callMatchVolunteers } from '../utils/aiClient.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { emitToUser } from '../services/socket.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const createRequestSchema = z.object({
  title: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(HELP_CATEGORIES),
  urgency: z.enum(['low', 'medium', 'high']).default('medium'),
  preferredDate: z.string().trim().min(1),
  preferredTime: z.string().trim().min(1),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  areaName: z.string().trim().max(120).optional(),
  serviceRadiusKm: z.number().min(1).max(50).default(3),
  requiredSkills: z.array(z.string().trim()).default([]),
  preferredLanguages: z.array(z.string().trim()).default(['English']),
  images: z.array(z.string().trim()).max(4).default([]),
});

const updateRequestSchema = z.object({
  title: z.string().trim().min(4).max(140).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  category: z.enum(HELP_CATEGORIES).optional(),
  urgency: z.enum(['low', 'medium', 'high']).optional(),
  preferredDate: z.string().trim().optional(),
  preferredTime: z.string().trim().optional(),
  serviceRadiusKm: z.number().min(1).max(50).optional(),
  requiredSkills: z.array(z.string().trim()).optional(),
  preferredLanguages: z.array(z.string().trim()).optional(),
});

const applySchema = z.object({
  message: z.string().trim().max(1000).default(''),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(800).default(''),
});

function serializeRequestForViewer(
  reqDoc: InstanceType<typeof HelpRequest>,
  viewerId: string,
  viewerCoords: [number, number]
) {
  const obj = reqDoc.toObject();
  const creatorId =
    typeof obj.createdBy === 'object' && obj.createdBy && '_id' in obj.createdBy
      ? String((obj.createdBy as { _id: unknown })._id)
      : String(obj.createdBy);
  const acceptedId =
    obj.acceptedVolunteer && typeof obj.acceptedVolunteer === 'object' && '_id' in obj.acceptedVolunteer
      ? String((obj.acceptedVolunteer as { _id: unknown })._id)
      : obj.acceptedVolunteer
        ? String(obj.acceptedVolunteer)
        : null;

  const canSeeExact = creatorId === viewerId || acceptedId === viewerId;
  const coords = obj.location?.coordinates || [72.8777, 19.076];

  return {
    ...obj,
    id: obj._id.toString(),
    distanceKm: haversineDistanceKm(viewerCoords, coords),
    location: {
      type: 'Point',
      coordinates: canSeeExact ? coords : approximateCoordinates(coords),
      areaName: obj.location?.areaName || 'Local Neighbourhood',
      isExact: canSeeExact,
    },
  };
}

// POST /api/v1/requests
router.post(
  '/',
  authenticate,
  validateBody(createRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = req.body as z.infer<typeof createRequestSchema>;
      const user = req.user!;

      const coords = data.coordinates || user.location.coordinates;
      const areaName = data.areaName || user.location.areaName || 'Local Neighbourhood';

      const helpRequest = await HelpRequest.create({
        title: data.title,
        description: data.description,
        category: data.category,
        urgency: data.urgency,
        preferredDate: data.preferredDate,
        preferredTime: data.preferredTime,
        location: {
          type: 'Point',
          coordinates: coords,
          areaName,
        },
        serviceRadiusKm: data.serviceRadiusKm,
        requiredSkills: data.requiredSkills,
        preferredLanguages: data.preferredLanguages,
        images: data.images,
        status: 'Open',
        createdBy: user._id,
      });

      await recordAuditLog({
        actorId: user._id,
        action: 'REQUEST_CREATED',
        targetType: 'HelpRequest',
        targetId: helpRequest._id.toString(),
      });

      res.status(201).json({
        success: true,
        request: serializeRequestForViewer(helpRequest, user._id.toString(), user.location.coordinates),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/requests (supports geospatial radius, category, urgency, status, search, date, mine)
router.get('/', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const {
      category,
      urgency,
      status,
      search,
      date,
      distanceKm,
      lng,
      lat,
      mine,
      page = '1',
      limit = '20',
    } = req.query as Record<string, string>;

    const viewer = req.user!;
    const centerCoords: [number, number] =
      lng && lat && !Number.isNaN(Number(lng)) && !Number.isNaN(Number(lat))
        ? [Number(lng), Number(lat)]
        : viewer.location.coordinates;

    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') filter.category = category;
    if (urgency && urgency !== 'all') filter.urgency = urgency;
    if (status && status !== 'all') filter.status = status;
    if (date) filter.preferredDate = date;
    if (mine === 'created') filter.createdBy = viewer._id;
    if (mine === 'volunteered') filter.acceptedVolunteer = viewer._id;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { requiredSkills: { $regex: search, $options: 'i' } },
      ];
    }

    if (distanceKm && !Number.isNaN(Number(distanceKm))) {
      const radiusMeters = Math.min(Math.max(Number(distanceKm), 0.5), 50) * 1000;
      filter.location = {
        $geoWithin: {
          $centerSphere: [centerCoords, radiusMeters / 6378100],
        },
      };
    }

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 50);

    const [items, total] = await Promise.all([
      HelpRequest.find(filter)
        .populate('createdBy', 'name profileImage areaName location')
        .populate('acceptedVolunteer', 'name profileImage')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      HelpRequest.countDocuments(filter),
    ]);

    const requests = items.map((doc) =>
      serializeRequestForViewer(doc, viewer._id.toString(), centerCoords)
    );

    res.json({
      success: true,
      requests,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/requests/:id
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const helpRequest = await HelpRequest.findById(req.params.id)
      .populate('createdBy', 'name profileImage bio languages location')
      .populate('acceptedVolunteer', 'name profileImage bio languages');

    if (!helpRequest) {
      throw new ApiError(404, 'Help request not found', 'NOT_FOUND');
    }

    const applications = await VolunteerApplication.find({ requestId: helpRequest._id })
      .populate('volunteerId', 'name profileImage bio skills languages availability location')
      .sort({ matchScore: -1, createdAt: -1 });

    res.json({
      success: true,
      request: serializeRequestForViewer(
        helpRequest,
        req.user!._id.toString(),
        req.user!.location.coordinates
      ),
      applications,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/requests/:id
router.patch(
  '/:id',
  authenticate,
  validateBody(updateRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const helpRequest = await HelpRequest.findById(req.params.id);
      if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

      if (
        helpRequest.createdBy.toString() !== req.user!._id.toString() &&
        req.user!.role !== 'Admin/Moderator'
      ) {
        throw new ApiError(403, 'Only the requester can edit this request.', 'FORBIDDEN');
      }

      if (!['Open', 'Matching'].includes(helpRequest.status)) {
        throw new ApiError(400, 'Cannot edit a request once accepted or completed.', 'INVALID_STATE');
      }

      Object.assign(helpRequest, req.body);
      await helpRequest.save();

      emitToUser(helpRequest.createdBy.toString(), 'request:updated', helpRequest);

      res.json({
        success: true,
        request: serializeRequestForViewer(
          helpRequest,
          req.user!._id.toString(),
          req.user!.location.coordinates
        ),
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/requests/:id/cancel
router.post('/:id/cancel', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const helpRequest = await HelpRequest.findById(req.params.id);
    if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

    if (
      helpRequest.createdBy.toString() !== req.user!._id.toString() &&
      req.user!.role !== 'Admin/Moderator'
    ) {
      throw new ApiError(403, 'Only the requester can cancel this request.', 'FORBIDDEN');
    }

    if (helpRequest.status === 'Completed' || helpRequest.status === 'Cancelled') {
      throw new ApiError(400, `Request is already ${helpRequest.status}.`, 'INVALID_STATE');
    }

    helpRequest.status = 'Cancelled';
    await helpRequest.save();

    if (helpRequest.acceptedVolunteer) {
      await createAndEmitNotification({
        userId: helpRequest.acceptedVolunteer,
        type: 'request_status',
        title: 'Help request cancelled',
        body: `"${helpRequest.title}" was cancelled by the requester.`,
        link: `/app/requests`,
        relatedId: helpRequest._id,
      });
    }

    res.json({ success: true, request: helpRequest });
  } catch (err) {
    next(err);
  }
});

async function runMatchingForRequest(requestId: string, requesterId: string) {
  const helpRequest = await HelpRequest.findById(requestId);
  if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

  const volunteers = await User.find({
    _id: { $ne: helpRequest.createdBy },
    accountStatus: 'active',
    'availability.discoveryEnabled': true,
  }).limit(120);

  const candidates = volunteers.map((v) => ({
    id: v._id.toString(),
    name: v.name,
    bio: v.bio,
    profileImage: v.profileImage,
    skills: v.skills,
    interests: v.interests,
    languages: v.languages,
    availability: v.availability,
    serviceRadiusKm: v.serviceRadiusKm,
    coordinates: v.location.coordinates,
    areaName: v.location.areaName || 'Local Neighbourhood',
    accountStatus: v.accountStatus,
    preferredLanguage: v.preferences?.preferredLanguage,
  }));

  const { matches, mode } = await callMatchVolunteers(
    {
      id: helpRequest._id.toString(),
      title: helpRequest.title,
      description: helpRequest.description,
      category: helpRequest.category,
      preferredDate: helpRequest.preferredDate,
      preferredTime: helpRequest.preferredTime,
      requiredSkills: helpRequest.requiredSkills,
      preferredLanguages: helpRequest.preferredLanguages,
      serviceRadiusKm: helpRequest.serviceRadiusKm,
      coordinates: helpRequest.location.coordinates,
    },
    candidates
  );

  if (helpRequest.createdBy.toString() === requesterId && helpRequest.status === 'Open' && matches.length > 0) {
    helpRequest.status = 'Matching';
    await helpRequest.save();
  }

  return { helpRequest, matches, mode };
}

// POST /api/v1/requests/:id/matches
router.post('/:id/matches', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await runMatchingForRequest(String(req.params.id), req.user!._id.toString());
    res.json({
      success: true,
      mode: result.mode,
      matches: result.matches,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/requests/:id/matches
router.get('/:id/matches', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await runMatchingForRequest(String(req.params.id), req.user!._id.toString());
    res.json({
      success: true,
      mode: result.mode,
      matches: result.matches,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/requests/:id/invite
router.post('/:id/invite', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { volunteerId } = req.body as { volunteerId?: string };
    if (!volunteerId) throw new ApiError(400, 'volunteerId is required', 'BAD_REQUEST');

    const helpRequest = await HelpRequest.findById(req.params.id);
    if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

    if (helpRequest.createdBy.toString() !== req.user!._id.toString()) {
      throw new ApiError(403, 'Only the requester can invite volunteers.', 'FORBIDDEN');
    }

    await createAndEmitNotification({
      userId: volunteerId,
      type: 'volunteer_invitation',
      title: 'You were invited to help a neighbour',
      body: `${req.user!.name} invited you to assist with "${helpRequest.title}".`,
      link: `/app/requests?id=${helpRequest._id.toString()}`,
      relatedId: helpRequest._id,
    });

    res.json({ success: true, message: 'Invitation sent to volunteer.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/requests/:id/applications
router.post(
  '/:id/applications',
  authenticate,
  validateBody(applySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const volunteer = req.user!;
      const helpRequest = await HelpRequest.findById(req.params.id);
      if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

      if (helpRequest.createdBy.toString() === volunteer._id.toString()) {
        throw new ApiError(400, 'You cannot apply to your own request.', 'INVALID_APPLICATION');
      }

      if (!['Open', 'Matching'].includes(helpRequest.status)) {
        throw new ApiError(400, 'This request is no longer accepting applications.', 'REQUEST_CLOSED');
      }

      const existing = await VolunteerApplication.findOne({
        requestId: helpRequest._id,
        volunteerId: volunteer._id,
      });
      if (existing) {
        throw new ApiError(409, 'You have already applied to this request.', 'DUPLICATE_APPLICATION');
      }

      const { matches } = await callMatchVolunteers(
        {
          id: helpRequest._id.toString(),
          title: helpRequest.title,
          description: helpRequest.description,
          category: helpRequest.category,
          preferredDate: helpRequest.preferredDate,
          preferredTime: helpRequest.preferredTime,
          requiredSkills: helpRequest.requiredSkills,
          preferredLanguages: helpRequest.preferredLanguages,
          serviceRadiusKm: helpRequest.serviceRadiusKm,
          coordinates: helpRequest.location.coordinates,
        },
        [
          {
            id: volunteer._id.toString(),
            name: volunteer.name,
            bio: volunteer.bio,
            profileImage: volunteer.profileImage,
            skills: volunteer.skills,
            interests: volunteer.interests,
            languages: volunteer.languages,
            availability: volunteer.availability,
            serviceRadiusKm: volunteer.serviceRadiusKm,
            coordinates: volunteer.location.coordinates,
            areaName: volunteer.location.areaName || 'Local Neighbourhood',
            accountStatus: volunteer.accountStatus,
          },
        ]
      );

      const matchData = matches[0];
      const application = await VolunteerApplication.create({
        requestId: helpRequest._id,
        volunteerId: volunteer._id,
        requesterId: helpRequest.createdBy,
        message: (req.body as z.infer<typeof applySchema>).message,
        matchScore: matchData?.matchScore,
        matchExplanation: matchData?.explanation || 'Applied directly by volunteer.',
        status: 'Pending',
      });

      if (helpRequest.status === 'Open') {
        helpRequest.status = 'Matching';
        await helpRequest.save();
      }

      await createAndEmitNotification({
        userId: helpRequest.createdBy,
        type: 'application_created',
        title: 'New volunteer application',
        body: `${volunteer.name} offered to help with "${helpRequest.title}".`,
        link: `/app/requests?id=${helpRequest._id.toString()}`,
        relatedId: helpRequest._id,
      });

      emitToUser(helpRequest.createdBy.toString(), 'application:created', application);

      res.status(201).json({ success: true, application });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/requests/:id/applications
router.get('/:id/applications', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const helpRequest = await HelpRequest.findById(req.params.id);
    if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

    const viewerId = req.user!._id.toString();
    const isOwner = helpRequest.createdBy.toString() === viewerId;
    const isAdmin = req.user!.role === 'Admin/Moderator';

    const filter = isOwner || isAdmin
      ? { requestId: helpRequest._id }
      : { requestId: helpRequest._id, volunteerId: req.user!._id };

    const applications = await VolunteerApplication.find(filter)
      .populate('volunteerId', 'name profileImage bio skills languages availability location')
      .sort({ createdAt: -1 });

    res.json({ success: true, applications });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/requests/:id/reviews
router.post(
  '/:id/reviews',
  authenticate,
  validateBody(reviewSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const helpRequest = await HelpRequest.findById(req.params.id);
      if (!helpRequest) throw new ApiError(404, 'Help request not found', 'NOT_FOUND');

      if (helpRequest.status !== 'Completed') {
        throw new ApiError(400, 'You can review assistance only after completion.', 'INVALID_STATE');
      }

      const reviewerId = req.user!._id.toString();
      const requesterId = helpRequest.createdBy.toString();
      const volunteerId = helpRequest.acceptedVolunteer?.toString();

      if (reviewerId !== requesterId && reviewerId !== volunteerId) {
        throw new ApiError(403, 'Only participants can submit a review.', 'FORBIDDEN');
      }

      const revieweeId = reviewerId === requesterId ? volunteerId : requesterId;
      if (!revieweeId) {
        throw new ApiError(400, 'No participant found to review.', 'BAD_REQUEST');
      }

      const { rating, comment } = req.body as z.infer<typeof reviewSchema>;
      const review = await Review.create({
        requestId: helpRequest._id,
        reviewerId: req.user!._id,
        revieweeId,
        rating,
        comment,
      });

      await createAndEmitNotification({
        userId: revieweeId,
        type: 'review_received',
        title: 'New community review',
        body: `${req.user!.name} left a ${rating}-star review for "${helpRequest.title}".`,
        link: `/app/requests`,
        relatedId: helpRequest._id,
      });

      res.status(201).json({ success: true, review });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
