import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ReportTargetType = 'User' | 'HelpRequest' | 'Resource' | 'CommunityEvent' | 'Message';
export type ReportStatus = 'Open' | 'Under Review' | 'Resolved' | 'Dismissed';

export interface IReport extends Document {
  _id: Types.ObjectId;
  reporterId: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: Types.ObjectId;
  reason: string;
  details: string;
  aiFlagged: boolean;
  status: ReportStatus;
  moderatorNotes: string;
  resolvedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['User', 'HelpRequest', 'Resource', 'CommunityEvent', 'Message'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    reason: { type: String, required: true, trim: true, maxlength: 140 },
    details: { type: String, trim: true, maxlength: 1500, default: '' },
    aiFlagged: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['Open', 'Under Review', 'Resolved', 'Dismissed'],
      default: 'Open',
      index: true,
    },
    moderatorNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model<IReport>('Report', reportSchema);
