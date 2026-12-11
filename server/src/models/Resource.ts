import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const RESOURCE_CATEGORIES = [
  'Books',
  'Educational Materials',
  'Tools',
  'Furniture',
  'Clothing',
  'Sports Equipment',
  'Electronics',
  'Mobility Aids',
  'Other Useful Items',
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];
export type ExchangeType = 'give' | 'donate' | 'lend' | 'borrow';
export type ResourceStatus = 'Available' | 'Requested' | 'Reserved' | 'Exchanged' | 'Unavailable';

export interface IResource extends Document {
  _id: Types.ObjectId;
  title: string;
  description: string;
  category: ResourceCategory;
  exchangeType: ExchangeType;
  condition: 'new' | 'like_new' | 'good' | 'fair';
  images: string[];
  availability: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
    areaName?: string;
  };
  owner: Types.ObjectId;
  status: ResourceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new Schema<IResource>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 5, maxlength: 1500 },
    category: { type: String, enum: RESOURCE_CATEGORIES, required: true },
    exchangeType: { type: String, enum: ['give', 'donate', 'lend', 'borrow'], required: true },
    condition: { type: String, enum: ['new', 'like_new', 'good', 'fair'], default: 'good' },
    images: { type: [String], default: [] },
    availability: { type: String, trim: true, default: 'Flexible pickup' },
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
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['Available', 'Requested', 'Reserved', 'Exchanged', 'Unavailable'],
      default: 'Available',
      index: true,
    },
  },
  { timestamps: true }
);

resourceSchema.index({ location: '2dsphere' });
resourceSchema.index({ status: 1, category: 1, createdAt: -1 });

export const Resource = mongoose.model<IResource>('Resource', resourceSchema);
