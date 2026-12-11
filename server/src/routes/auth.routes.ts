import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User, type IUser } from '../models/User.js';
import {
  authenticate,
  signAccessToken,
  signRefreshToken,
  type AuthenticatedRequest,
  type AuthJwtPayload,
} from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(128),
  role: z.enum(['Citizen', 'Volunteer', 'Community Organizer']).optional(),
  areaName: z.string().trim().max(120).optional(),
  coordinates: z.tuple([z.number(), z.number()]).optional(),
  skills: z.array(z.string().trim()).optional(),
  languages: z.array(z.string().trim()).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

function sanitizeOwnUser(user: IUser) {
  return {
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
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  async (req, res, next) => {
    try {
      const { name, email, password, role, areaName, coordinates, skills, languages } =
        req.body as z.infer<typeof registerSchema>;

      const existing = await User.findOne({ email });
      if (existing) {
        throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_TAKEN');
      }

      const passwordHash = await bcrypt.hash(password, 12);

      // Never allow client self-registration as Admin/Moderator
      const safeRole = role && ['Citizen', 'Volunteer', 'Community Organizer'].includes(role)
        ? role
        : 'Citizen';

      const user = await User.create({
        name,
        email,
        passwordHash,
        role: safeRole,
        skills: skills || [],
        languages: languages?.length ? languages : ['English'],
        location: {
          type: 'Point',
          coordinates: coordinates || [72.8777, 19.076],
          areaName: areaName || 'Oakridge Neighbourhood',
        },
      });

      const accessToken = signAccessToken(user);
      const refreshToken = signRefreshToken(user);

      await recordAuditLog({
        actorId: user._id,
        action: 'USER_REGISTERED',
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        accessToken,
        refreshToken,
        user: sanitizeOwnUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      if (user.accountStatus === 'suspended') {
        throw new ApiError(403, 'This account is suspended.', 'ACCOUNT_SUSPENDED');
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      const accessToken = signAccessToken(user);
      const refreshToken = signRefreshToken(user);

      await recordAuditLog({
        actorId: user._id,
        action: 'USER_LOGGED_IN',
        targetType: 'User',
        targetId: user._id.toString(),
        ipAddress: req.ip,
      });

      res.json({
        success: true,
        accessToken,
        refreshToken,
        user: sanitizeOwnUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = (req.body as { refreshToken?: string })?.refreshToken;
    if (!refreshToken) {
      throw new ApiError(400, 'Refresh token required', 'BAD_REQUEST');
    }
    const payload = jwt.verify(refreshToken, env.jwtRefreshSecret) as AuthJwtPayload;
    if (payload.type !== 'refresh') {
      throw new ApiError(401, 'Invalid refresh token', 'INVALID_TOKEN');
    }
    const user = await User.findById(payload.sub);
    if (!user || user.accountStatus === 'suspended') {
      throw new ApiError(401, 'Account unavailable', 'UNAUTHORIZED');
    }
    res.json({
      success: true,
      accessToken: signAccessToken(user),
    });
  } catch (err) {
    if (err instanceof ApiError) {
      next(err);
      return;
    }
    next(new ApiError(401, 'Refresh token expired or invalid', 'INVALID_TOKEN'));
  }
});

router.post('/logout', authenticate, async (req: AuthenticatedRequest, res) => {
  await recordAuditLog({
    actorId: req.user?._id,
    action: 'USER_LOGGED_OUT',
    targetType: 'User',
    targetId: req.user?._id.toString(),
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  res.json({
    success: true,
    user: sanitizeOwnUser(req.user!),
  });
});

router.post(
  '/change-password',
  authenticate,
  validateBody(changePasswordSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
      const user = await User.findById(req.user!._id).select('+passwordHash');
      if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');

      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        throw new ApiError(400, 'Current password is incorrect.', 'INVALID_PASSWORD');
      }

      user.passwordHash = await bcrypt.hash(newPassword, 12);
      await user.save();

      await recordAuditLog({
        actorId: user._id,
        action: 'PASSWORD_CHANGED',
        targetType: 'User',
        targetId: user._id.toString(),
      });

      res.json({ success: true, message: 'Password updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/account', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!._id;
    await User.findByIdAndDelete(userId);
    await recordAuditLog({
      actorId: userId,
      action: 'ACCOUNT_DELETED',
      targetType: 'User',
      targetId: userId.toString(),
    });
    res.json({ success: true, message: 'Account deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
