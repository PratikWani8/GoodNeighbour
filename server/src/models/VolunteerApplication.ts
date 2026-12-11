import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ApplicationStatus = 'Pending' | 'Accepted' | 'Declined' | 'Withdrawn';

export interface IVolunteerApplication extends Document {
  _id: Types.ObjectId;
  requestId: Types.ObjectId;
  volunteerId: Types.ObjectId;
  requesterId: Types.ObjectId;
  message: string;
  matchScore?: number;
  matchExplanation?: string;
  status: ApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerApplicationSchema = new Schema<IVolunteerApplication>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: 'HelpRequest', required: true, index: true },
    volunteerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    matchScore: { type: Number, min: 0, max: 100 },
    matchExplanation: { type: String, trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Declined', 'Withdrawn'],
      default: 'Pending',
      index: true,
    },
  },
  { timestamps: true }
);

volunteerApplicationSchema.index({ requestId: 1, volunteerId: 1 }, { unique: true });

export const VolunteerApplication = mongoose.model<IVolunteerApplication>(
  'VolunteerApplication',
  volunteerApplicationSchema
);
