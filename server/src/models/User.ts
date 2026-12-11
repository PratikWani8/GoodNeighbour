import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type UserRole = 'Citizen' | 'Volunteer' | 'Community Organizer' | 'Admin/Moderator';
export type AccountStatus = 'active' | 'restricted' | 'suspended';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  age?: number;
  bio: string;
  profileImage: string;
  skills: string[];
  interests: string[];
  languages: string[];
  availability: {
    days: string[];
    timeSlots: string[];
    categories: string[];
    discoveryEnabled: boolean;
  };
  serviceRadiusKm: number;
  location: {
    type: 'Point';
    coordinates: [number, number];
    areaName?: string;
  };
  role: UserRole;
  accountStatus: AccountStatus;
  verificationStatus: {
    emailVerified: boolean;
    phoneVerified: boolean;
    identityVerified: boolean;
  };
  preferences: {
    publicProfile: boolean;
    shareApproximateLocation: boolean;
    consentContactSharing: boolean;
    emailNotifications: boolean;
    inAppNotifications: boolean;
    preferredLanguage: string;
  };
  blockedUsers: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, select: false, default: '' },
    age: { type: Number, min: 13, max: 120, select: false },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    profileImage: { type: String, default: '' },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    languages: { type: [String], default: ['English'] },
    availability: {
      days: { type: [String], default: ['Saturday', 'Sunday'] },
      timeSlots: { type: [String], default: ['Morning', 'Afternoon'] },
      categories: { type: [String], default: [] },
      discoveryEnabled: { type: Boolean, default: true },
    },
    serviceRadiusKm: { type: Number, default: 5, min: 1, max: 50 },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [72.8777, 19.076], // [longitude, latitude]
        validate: {
          validator: (val: number[]) => Array.isArray(val) && val.length === 2,
          message: 'Location coordinates must be [longitude, latitude]',
        },
      },
      areaName: { type: String, trim: true, default: 'Local Neighbourhood' },
    },
    role: {
      type: String,
      enum: ['Citizen', 'Volunteer', 'Community Organizer', 'Admin/Moderator'],
      default: 'Citizen',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'restricted', 'suspended'],
      default: 'active',
    },
    verificationStatus: {
      emailVerified: { type: Boolean, default: false },
      phoneVerified: { type: Boolean, default: false },
      identityVerified: { type: Boolean, default: false },
    },
    preferences: {
      publicProfile: { type: Boolean, default: true },
      shareApproximateLocation: { type: Boolean, default: true },
      consentContactSharing: { type: Boolean, default: false },
      emailNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true },
      preferredLanguage: { type: String, default: 'English' },
    },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

userSchema.index({ location: '2dsphere' });
userSchema.index({ role: 1, accountStatus: 1, 'availability.discoveryEnabled': 1 });

export const User = mongoose.model<IUser>('User', userSchema);
