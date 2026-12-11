import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ResourceRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'PickedUp'
  | 'Returned'
  | 'Completed'
  | 'Cancelled';

export interface IResourceRequest extends Document {
  _id: Types.ObjectId;
  resourceId: Types.ObjectId;
  requesterId: Types.ObjectId;
  ownerId: Types.ObjectId;
  message: string;
  pickupDate?: string;
  returnDate?: string;
  status: ResourceRequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

const resourceRequestSchema = new Schema<IResourceRequest>(
  {
    resourceId: { type: Schema.Types.ObjectId, ref: 'Resource', required: true, index: true },
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, trim: true, maxlength: 800, default: '' },
    pickupDate: { type: String, trim: true, default: '' },
    returnDate: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'PickedUp', 'Returned', 'Completed', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
  },
  { timestamps: true }
);

resourceRequestSchema.index({ resourceId: 1, requesterId: 1, status: 1 });

export const ResourceRequest = mongoose.model<IResourceRequest>(
  'ResourceRequest',
  resourceRequestSchema
);
