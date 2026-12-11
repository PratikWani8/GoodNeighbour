import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type NotificationType =
  | 'application_created'
  | 'volunteer_invitation'
  | 'application_accepted'
  | 'application_declined'
  | 'request_status'
  | 'message_new'
  | 'resource_requested'
  | 'resource_updated'
  | 'event_registered'
  | 'event_reminder'
  | 'review_received'
  | 'safety_alert';

export interface INotification extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  relatedId?: Types.ObjectId | null;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'application_created',
        'volunteer_invitation',
        'application_accepted',
        'application_declined',
        'request_status',
        'message_new',
        'resource_requested',
        'resource_updated',
        'event_registered',
        'event_reminder',
        'review_received',
        'safety_alert',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, trim: true, default: '' },
    relatedId: { type: Schema.Types.ObjectId, default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
