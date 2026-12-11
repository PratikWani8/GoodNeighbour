import { Router } from 'express';
import { z } from 'zod';
import { Resource, RESOURCE_CATEGORIES } from '../models/Resource.js';
import { ResourceRequest } from '../models/ResourceRequest.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ApiError } from '../utils/apiError.js';
import { approximateCoordinates, haversineDistanceKm } from '../utils/geo.js';
import { createAndEmitNotification } from '../services/notificationService.js';
import { emitToUser } from '../services/socket.js';

const router = Router();

const createResourceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(1500),
  category: z.enum(RESOURCE_CATEGORIES),
  exchangeType: z.enum(['give', 'donate', 'lend', 'borrow']),
  condition: z.enum(['new', 'like_new', 'good', 'fair']).default('good'),
  images: z.array(z.string().trim()).max(4).default([]),
  availability: z.string().trim().default('Flexible pickup'),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  areaName: z.string().trim().max(120).optional(),
});

const updateResourceSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(5).max(1500).optional(),
  availability: z.string().trim().optional(),
  status: z.enum(['Available', 'Requested', 'Reserved', 'Exchanged', 'Unavailable']).optional(),
});

const requestItemSchema = z.object({
  message: z.string().trim().max(800).default(''),
  pickupDate: z.string().trim().optional(),
  returnDate: z.string().trim().optional(),
});

const updateResourceReqSchema = z.object({
  status: z.enum(['Approved', 'Rejected', 'PickedUp', 'Returned', 'Completed', 'Cancelled']),
});

function serializeResource(
  resDoc: InstanceType<typeof Resource>,
  viewerId: string,
  viewerCoords: [number, number]
) {
  const obj = resDoc.toObject();
  const ownerId =
    typeof obj.owner === 'object' && obj.owner && '_id' in obj.owner
      ? String((obj.owner as { _id: unknown })._id)
      : String(obj.owner);
  const coords = obj.location?.coordinates || [72.8777, 19.076];
  const isOwner = ownerId === viewerId;

  return {
    ...obj,
    id: obj._id.toString(),
    distanceKm: haversineDistanceKm(viewerCoords, coords),
    location: {
      type: 'Point',
      coordinates: isOwner ? coords : approximateCoordinates(coords),
      areaName: obj.location?.areaName || 'Local Neighbourhood',
    },
  };
}

// POST /api/v1/resources
router.post(
  '/',
  authenticate,
  validateBody(createResourceSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = req.body as z.infer<typeof createResourceSchema>;
      const user = req.user!;
      const resource = await Resource.create({
        title: data.title,
        description: data.description,
        category: data.category,
        exchangeType: data.exchangeType,
        condition: data.condition,
        images: data.images,
        availability: data.availability,
        location: {
          type: 'Point',
          coordinates: data.coordinates || user.location.coordinates,
          areaName: data.areaName || user.location.areaName || 'Local Neighbourhood',
        },
        owner: user._id,
        status: 'Available',
      });

      res.status(201).json({
        success: true,
        resource: serializeResource(resource, user._id.toString(), user.location.coordinates),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/resources
router.get('/', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const {
      category,
      exchangeType,
      status,
      search,
      distanceKm,
      mine,
      page = '1',
      limit = '24',
    } = req.query as Record<string, string>;

    const viewer = req.user!;
    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') filter.category = category;
    if (exchangeType && exchangeType !== 'all') filter.exchangeType = exchangeType;
    if (status && status !== 'all') filter.status = status;
    if (mine === 'true') filter.owner = viewer._id;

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

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 24, 1), 50);

    const [items, total] = await Promise.all([
      Resource.find(filter)
        .populate('owner', 'name profileImage location')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Resource.countDocuments(filter),
    ]);

    res.json({
      success: true,
      resources: items.map((doc) =>
        serializeResource(doc, viewer._id.toString(), viewer.location.coordinates)
      ),
      pagination: { page: pageNum, limit: limitNum, total },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/resources/requests/mine
router.get('/requests/mine', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    const requests = await ResourceRequest.find({
      $or: [{ requesterId: userId }, { ownerId: userId }],
    })
      .populate('resourceId', 'title category exchangeType status')
      .populate('requesterId', 'name profileImage')
      .populate('ownerId', 'name profileImage')
      .sort({ createdAt: -1 });

    res.json({ success: true, requests });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/resources/requests/:reqId
router.patch(
  '/requests/:reqId',
  authenticate,
  validateBody(updateResourceReqSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body as z.infer<typeof updateResourceReqSchema>;
      const resReq = await ResourceRequest.findById(req.params.reqId);
      if (!resReq) throw new ApiError(404, 'Resource request not found', 'NOT_FOUND');

      const actorId = req.user!._id.toString();
      const isOwner = resReq.ownerId.toString() === actorId;
      const isRequester = resReq.requesterId.toString() === actorId;

      if (['Approved', 'Rejected', 'PickedUp', 'Returned', 'Completed'].includes(status) && !isOwner) {
        throw new ApiError(403, 'Only the resource owner can perform this status update.', 'FORBIDDEN');
      }
      if (status === 'Cancelled' && !isRequester && !isOwner) {
        throw new ApiError(403, 'Not authorized to cancel this request.', 'FORBIDDEN');
      }

      const resource = await Resource.findById(resReq.resourceId);
      if (!resource) throw new ApiError(404, 'Resource not found', 'NOT_FOUND');

      resReq.status = status;
      await resReq.save();

      if (status === 'Approved' || status === 'PickedUp') {
        resource.status = 'Reserved';
      } else if (status === 'Completed') {
        resource.status = resource.exchangeType === 'lend' ? 'Available' : 'Exchanged';
      } else if (status === 'Returned') {
        resource.status = 'Available';
      } else if (status === 'Rejected' || status === 'Cancelled') {
        const pendingOther = await ResourceRequest.countDocuments({
          resourceId: resource._id,
          status: 'Pending',
        });
        resource.status = pendingOther > 0 ? 'Requested' : 'Available';
      }
      await resource.save();

      const notifyUserId = isOwner ? resReq.requesterId : resReq.ownerId;
      await createAndEmitNotification({
        userId: notifyUserId,
        type: 'resource_updated',
        title: `Resource request ${status}`,
        body: `Your request for "${resource.title}" was marked ${status}.`,
        link: '/app/resources',
        relatedId: resource._id,
      });

      emitToUser(notifyUserId.toString(), 'resource:updated', { resource, resourceRequest: resReq });

      res.json({ success: true, resourceRequest: resReq, resource });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/resources/:id
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id).populate(
      'owner',
      'name profileImage bio location'
    );
    if (!resource) throw new ApiError(404, 'Resource not found', 'NOT_FOUND');

    const requests = await ResourceRequest.find({ resourceId: resource._id })
      .populate('requesterId', 'name profileImage')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      resource: serializeResource(
        resource,
        req.user!._id.toString(),
        req.user!.location.coordinates
      ),
      requests,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/resources/:id
router.patch(
  '/:id',
  authenticate,
  validateBody(updateResourceSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const resource = await Resource.findById(req.params.id);
      if (!resource) throw new ApiError(404, 'Resource not found', 'NOT_FOUND');

      if (
        resource.owner.toString() !== req.user!._id.toString() &&
        req.user!.role !== 'Admin/Moderator'
      ) {
        throw new ApiError(403, 'Only the owner can update this resource.', 'FORBIDDEN');
      }

      Object.assign(resource, req.body);
      await resource.save();

      res.json({
        success: true,
        resource: serializeResource(
          resource,
          req.user!._id.toString(),
          req.user!.location.coordinates
        ),
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/resources/:id/requests
router.post(
  '/:id/requests',
  authenticate,
  validateBody(requestItemSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const resource = await Resource.findById(req.params.id);
      if (!resource) throw new ApiError(404, 'Resource not found', 'NOT_FOUND');

      if (resource.owner.toString() === req.user!._id.toString()) {
        throw new ApiError(400, 'You cannot request your own resource.', 'BAD_REQUEST');
      }

      if (!['Available', 'Requested'].includes(resource.status)) {
        throw new ApiError(400, 'This resource is not currently available.', 'UNAVAILABLE');
      }

      const body = req.body as z.infer<typeof requestItemSchema>;
      const existing = await ResourceRequest.findOne({
        resourceId: resource._id,
        requesterId: req.user!._id,
        status: { $in: ['Pending', 'Approved', 'PickedUp'] },
      });
      if (existing) {
        throw new ApiError(409, 'You already have an active request for this item.', 'DUPLICATE_REQUEST');
      }

      const resourceRequest = await ResourceRequest.create({
        resourceId: resource._id,
        requesterId: req.user!._id,
        ownerId: resource.owner,
        message: body.message,
        pickupDate: body.pickupDate || '',
        returnDate: body.returnDate || '',
        status: 'Pending',
      });

      if (resource.status === 'Available') {
        resource.status = 'Requested';
        await resource.save();
      }

      await createAndEmitNotification({
        userId: resource.owner,
        type: 'resource_requested',
        title: 'New resource request',
        body: `${req.user!.name} requested "${resource.title}".`,
        link: '/app/resources',
        relatedId: resource._id,
      });

      emitToUser(resource.owner.toString(), 'resource:requested', {
        resource,
        resourceRequest,
      });

      res.status(201).json({ success: true, resourceRequest });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
