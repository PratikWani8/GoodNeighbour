import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const HELP_CATEGORIES = [
  'Grocery and Essentials',
  'Elderly Assistance',
  'Education and Tutoring',
  'Household Support',
  'Transportation Accompaniment',
  'Community Support',
  'Other Non-Emergency Assistance',
] as const;

export type HelpCategory = (typeof HELP_CATEGORIES)[number];
export type RequestUrgency = 'low' | 'medium' | 'high';
export type RequestStatus =
  | 'Open'
  | 'Matching'
  | 'Accepted'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Disputed';

export interface IHelpRequest extends Document {
  _id: Types.ObjectId;
  title: string;
  description: string;
  category: HelpCategory;
  urgency: RequestUrgency;
  preferredDate: string;
  preferredTime: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
    areaName?: string;
  };
  serviceRadiusKm: number;
  requiredSkills: string[];
  preferredLanguages: string[];
  images: string[];
  status: RequestStatus;
  createdBy: Types.ObjectId;
  acceptedVolunteer?: Types.ObjectId | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const helpRequestSchema = new Schema<IHelpRequest>(
  {
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    category: {
      type: String,
      enum: HELP_CATEGORIES,
      required: true,
    },
    urgency: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    preferredDate: { type: String, required: true, trim: true },
    preferredTime: { type: String, required: true, trim: true },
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
      areaName: { type: String, trim: true, default: 'Local Neighbourhood' },
    },
    serviceRadiusKm: { type: Number, default: 3, min: 1, max: 50 },
    requiredSkills: { type: [String], default: [] },
    preferredLanguages: { type: [String], default: ['English'] },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['Open', 'Matching', 'Accepted', 'In Progress', 'Completed', 'Cancelled', 'Disputed'],
      default: 'Open',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    acceptedVolunteer: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

helpRequestSchema.index({ location: '2dsphere' });
helpRequestSchema.index({ status: 1, category: 1, createdAt: -1 });

export const HelpRequest = mongoose.model<IHelpRequest>('HelpRequest', helpRequestSchema);
