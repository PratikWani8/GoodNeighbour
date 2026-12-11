import type { Types } from 'mongoose';
import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditLog(params: {
  actorId?: Types.ObjectId | string | null;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    await AuditLog.create({
      actorId: params.actorId || null,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId || '',
      metadata: params.metadata || {},
      ipAddress: params.ipAddress || '',
    });
  } catch {
    // Non-blocking audit logging
  }
}
