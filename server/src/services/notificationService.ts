import type { Types } from 'mongoose';
import { Notification, type NotificationType } from '../models/Notification.js';
import { emitToUser } from './socket.js';

export async function createAndEmitNotification(params: {
  userId: Types.ObjectId | string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  relatedId?: Types.ObjectId | string | null;
}) {
  const notification = await Notification.create({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    link: params.link || '',
    relatedId: params.relatedId || null,
  });

  emitToUser(params.userId.toString(), 'notification:new', notification);
  return notification;
}
