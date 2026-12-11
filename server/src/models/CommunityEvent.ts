import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const EVENT_CATEGORIES = [
  'Neighborhood Cleanup',
  'Tree Plantation',
  'Book Donation Drive',
  'Food Distribution',
  'Educational Workshop',
  'Community Awareness',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type EventStatus = 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';

export interface ICommunityEvent extends Document {
  _id: Types.ObjectId;
  title: string;
  description: string;
  category: EventCategory;
  organizer: Types.ObjectId;
  location: {
    type: 'Point';
    coordinates: [number, number];
    areaName?: string;
  };
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  requiredSkills: string[];
  participants: Types.ObjectId[];
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
}

const communityEventSchema = new Schema<ICommunityEvent>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (val: number[]) => Array.isArray(val) && val.length === 2,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
      areaName: { type: String, trim: true, default: 'Community Space' },
    },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 1000, default: 25 },
    requiredSkills: { type: [String], default: [] },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Upcoming',
      index: true,
    },
  },
  { timestamps: true }
);

communityEventSchema.index({ location: '2dsphere' });
communityEventSchema.index({ status: 1, date: 1 });

export const CommunityEvent = mongoose.model<ICommunityEvent>(
  'CommunityEvent',
  communityEventSchema
);
