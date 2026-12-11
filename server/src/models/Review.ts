import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IReview extends Document {
  _id: Types.ObjectId;
  requestId: Types.ObjectId;
  reviewerId: Types.ObjectId;
  revieweeId: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: 'HelpRequest', required: true, index: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    revieweeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 800, default: '' },
  },
  { timestamps: true }
);

reviewSchema.index({ requestId: 1, reviewerId: 1 }, { unique: true });

export const Review = mongoose.model<IReview>('Review', reviewSchema);
