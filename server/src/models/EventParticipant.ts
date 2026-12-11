import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IEventParticipant extends Document {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  userId: Types.ObjectId;
  status: 'Registered' | 'Attended' | 'Cancelled';
  reminderSent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const eventParticipantSchema = new Schema<IEventParticipant>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'CommunityEvent', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['Registered', 'Attended', 'Cancelled'],
      default: 'Registered',
    },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

eventParticipantSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export const EventParticipant = mongoose.model<IEventParticipant>(
  'EventParticipant',
  eventParticipantSchema
);
