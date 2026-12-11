import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type IUser, type UserRole } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';

export interface AuthJwtPayload {
  sub: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  requestId?: string;
}

export function signAccessToken(user: IUser): string {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, type: 'access' } satisfies AuthJwtPayload,
    env.jwtSecret,
    { expiresIn: '2h' }
  );
}

export function signRefreshToken(user: IUser): string {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, type: 'refresh' } satisfies AuthJwtPayload,
    env.jwtRefreshSecret,
    { expiresIn: '7d' }
  );
}

export function verifyAccessToken(token: string): AuthJwtPayload {
  const payload = jwt.verify(token, env.jwtSecret) as AuthJwtPayload;
  if (payload.type !== 'access') {
    throw new ApiError(401, 'Invalid token type', 'INVALID_TOKEN');
  }
  return payload;
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
    }
    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'User account not found', 'UNAUTHORIZED');
    }
    if (user.accountStatus === 'suspended') {
      throw new ApiError(403, 'Your account has been suspended', 'ACCOUNT_SUSPENDED');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      next(err);
      return;
    }
    next(new ApiError(401, 'Session expired or invalid token', 'INVALID_TOKEN'));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, 'Insufficient permissions for this action', 'FORBIDDEN'));
      return;
    }
    next();
  };
}
