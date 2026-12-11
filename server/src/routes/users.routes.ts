import { Router } from 'express';
import { z } from 'zod';
import { User, type IUser } from '../models/User.js';
import { Review } from '../models/Review.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { ApiError } from '../utils/apiError.js';
import { approximateCoordinates, haversineDistanceKm } from '../utils/geo.js';

const router = Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(24).optional(),
  skills: z.array(z.string().trim().max(50)).max(25).optional(),
  interests: z.array(z.string().trim().max(50)).max(25).optional(),
  languages: z.array(z.string().trim().max(40)).max(12).optional(),
  serviceRadiusKm: z.number().min(1).max(50).optional(),
  role: z.enum(['Citizen', 'Volunteer', 'Community Organizer']).optional(),
  location: z
    .object({
      coordinates: z.tuple([z.number(), z.number()]),
      areaName: z.string().trim().max(120).optional(),
    })
    .optional(),
  availability: z
    .object({
      days: z.array(z.string()).optional(),
      timeSlots: z.array(z.string()).optional(),
      categories: z.array(z.string()).optional(),
      discoveryEnabled: z.boolean().optional(),
    })
    .optional(),
  preferences: z
    .object({
      publicProfile: z.boolean().optional(),
      shareApproximateLocation: z.boolean().optional(),
      consentContactSharing: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
      inAppNotifications: z.boolean().optional(),
      preferredLanguage: z.string().optional(),
    })
    .optional(),
});

function toPublicProfile(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    bio: user.bio,
    profileImage: user.profileImage,
    skills: user.skills,
    interests: user.interests,
    languages: user.languages,
    availability: user.availability,
    serviceRadiusKm: user.serviceRadiusKm,
    role: user.role,
    verificationStatus: user.verificationStatus,
    location: {
      type: 'Point',
      coordinates: user.preferences?.shareApproximateLocation !== false
        ? approximateCoordinates(user.location.coordinates)
        : [0, 0],
      areaName: user.location.areaName || 'Local Neighbourhood',
    },
    createdAt: user.createdAt,
  };
}

// Discover opted-in nearby volunteers
router.get('/volunteers', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { skill, language, day, maxDistanceKm = '10', search } = req.query as Record<string, string>;
    const viewer = req.user!;
    const blockedIds = new Set(viewer.blockedUsers.map((id) => id.toString()));

    const query: Record<string, unknown> = {
      accountStatus: 'active',
      'availability.discoveryEnabled': true,
      'preferences.publicProfile': { $ne: false },
      _id: { $ne: viewer._id },
    };

    if (skill) {
      query.skills = { $regex: skill, $options: 'i' };
    }
    if (language) {
      query.languages = { $regex: language, $options: 'i' };
    }
    if (day) {
      query['availability.days'] = { $regex: day, $options: 'i' };
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { skills: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } },
      ];
    }

    const candidates = await User.find(query).limit(100);
    const maxKm = Math.min(Math.max(Number(maxDistanceKm) || 10, 1), 50);

    const enriched = candidates
      .filter((u) => !blockedIds.has(u._id.toString()))
      .map((u) => {
        const distanceKm = haversineDistanceKm(
          viewer.location.coordinates,
          u.location.coordinates
        );
        return {
          ...toPublicProfile(u),
          distanceKm,
        };
      })
      .filter((u) => u.distanceKm <= maxKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    res.json({ success: true, volunteers: enriched });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/me',
  authenticate,
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const updates = req.body as z.infer<typeof updateProfileSchema>;
      const user = req.user!;

      if (updates.name !== undefined) user.name = updates.name;
      if (updates.bio !== undefined) user.bio = updates.bio;
      if (updates.phone !== undefined) user.phone = updates.phone;
      if (updates.skills !== undefined) user.skills = updates.skills;
      if (updates.interests !== undefined) user.interests = updates.interests;
      if (updates.languages !== undefined) user.languages = updates.languages;
      if (updates.serviceRadiusKm !== undefined) user.serviceRadiusKm = updates.serviceRadiusKm;
      if (updates.role !== undefined && user.role !== 'Admin/Moderator') {
        user.role = updates.role;
      }
      if (updates.location) {
        user.location = {
          type: 'Point',
          coordinates: updates.location.coordinates,
          areaName: updates.location.areaName ?? user.location.areaName,
        };
      }
      if (updates.availability) {
        user.availability = {
          days: updates.availability.days ?? user.availability.days,
          timeSlots: updates.availability.timeSlots ?? user.availability.timeSlots,
          categories: updates.availability.categories ?? user.availability.categories,
          discoveryEnabled:
            updates.availability.discoveryEnabled ?? user.availability.discoveryEnabled,
        };
      }
      if (updates.preferences) {
        user.preferences = {
          publicProfile: updates.preferences.publicProfile ?? user.preferences.publicProfile,
          shareApproximateLocation:
            updates.preferences.shareApproximateLocation ??
            user.preferences.shareApproximateLocation,
          consentContactSharing:
            updates.preferences.consentContactSharing ??
            user.preferences.consentContactSharing,
          emailNotifications:
            updates.preferences.emailNotifications ?? user.preferences.emailNotifications,
          inAppNotifications:
            updates.preferences.inAppNotifications ?? user.preferences.inAppNotifications,
          preferredLanguage:
            updates.preferences.preferredLanguage ?? user.preferences.preferredLanguage,
        };
      }

      await user.save();

      res.json({
        success: true,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          bio: user.bio,
          profileImage: user.profileImage,
          skills: user.skills,
          interests: user.interests,
          languages: user.languages,
          availability: user.availability,
          serviceRadiusKm: user.serviceRadiusKm,
          location: user.location,
          role: user.role,
          accountStatus: user.accountStatus,
          verificationStatus: user.verificationStatus,
          preferences: user.preferences,
          blockedUsers: user.blockedUsers,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/me/avatar',
  authenticate,
  imageUpload.single('avatar'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.file) {
        throw new ApiError(400, 'Please select an image file to upload.', 'MISSING_FILE');
      }
      const imageUrl = await uploadImageBuffer(req.file.buffer, req.file.mimetype, 'avatars');
      req.user!.profileImage = imageUrl;
      await req.user!.save();

      res.json({ success: true, profileImage: imageUrl });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/:id/block', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const targetId = String(req.params.id);
    if (targetId === req.user!._id.toString()) {
      throw new ApiError(400, 'You cannot block yourself.', 'BAD_REQUEST');
    }
    await User.findByIdAndUpdate(req.user!._id, {
      $addToSet: { blockedUsers: targetId },
    });
    res.json({ success: true, message: 'User blocked.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/block', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const targetId = String(req.params.id);
    await User.findByIdAndUpdate(req.user!._id, {
      $pull: { blockedUsers: targetId },
    });
    res.json({ success: true, message: 'User unblocked.' });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found', 'NOT_FOUND');
    }
    if (!user.preferences.publicProfile && user._id.toString() !== req.user!._id.toString()) {
      throw new ApiError(403, 'This member profile is private.', 'PRIVATE_PROFILE');
    }

    const reviews = await Review.find({ revieweeId: user._id })
      .populate('reviewerId', 'name profileImage')
      .sort({ createdAt: -1 })
      .limit(10);

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1))
        : null;

    res.json({
      success: true,
      user: {
        ...toPublicProfile(user),
        avgRating,
        reviewCount: reviews.length,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
