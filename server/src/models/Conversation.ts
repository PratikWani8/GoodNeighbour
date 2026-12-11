import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IConversation extends Document {
  _id: Types.ObjectId;
  participants: Types.ObjectId[];
  contextType: 'direct' | 'request' | 'resource';
  contextId?: Types.ObjectId | null;
  contextTitle?: string;
  lastMessageText: string;
  lastMessageAt: Date;
  unreadCounts: Map<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: [
      { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ],
    contextType: {
      type: String,
      enum: ['direct', 'request', 'resource'],
      default: 'direct',
    },
    contextId: { type: Schema.Types.ObjectId, default: null },
    contextTitle: { type: String, trim: true, default: '' },
    lastMessageText: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);
