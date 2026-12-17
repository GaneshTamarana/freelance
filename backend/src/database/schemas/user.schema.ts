import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Schema as MongooseSchema } from 'mongoose';
import {
  encrypt,
  decrypt,
  blindIndex,
} from '../../shared/utils/encryption.util.js';

// Explicit sub-schema for refundAccount to avoid Mongoose 'type' keyword ambiguity
const RefundAccountSchema = new MongooseSchema(
  {
    accountType: { type: String, enum: ['upi', 'bank'] },
    upiId: { type: String },
    accountNumber: { type: String },
    ifsc: { type: String },
    bankName: { type: String },
    holderName: { type: String },
  },
  { _id: false },
);

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  toJSON: { getters: true, virtuals: true },
  toObject: { getters: true, virtuals: true },
})
export class User {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: false, default: '' })
  lastName?: string;

  // Virtual full name computed from firstName and lastName
  name?: string;

  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  username?: string;

  @Prop({
    required: true,
    unique: true,
    select: false,
    get: (val: string) => decrypt(val),
  })
  email: string;

  @Prop({ unique: true, index: true, select: false })
  emailHash: string;

  @Prop({ select: false })
  password?: string;

  @Prop({
    unique: true,
    sparse: true,
    select: false,
    get: (val: string) => decrypt(val),
  })
  phoneNumber?: string;

  @Prop({ sparse: true, index: true, select: false })
  phoneHash?: string;

  @Prop({ type: [String], default: ['USER'], index: true })
  roles: string[];

  @Prop({
    select: false,
    get: (val: string) => decrypt(val),
  })
  googleId?: string;

  @Prop({ sparse: true, index: true, select: false })
  googleIdHash?: string;

  @Prop()
  avatar?: string;

  @Prop()
  dob?: string;

  @Prop()
  gender?: string;

  @Prop()
  address?: string;

  @Prop()
  city?: string;

  @Prop()
  state?: string;

  @Prop()
  pinCode?: string;

  @Prop()
  bio?: string;

  @Prop()
  professionalHeadline?: string;

  @Prop()
  location?: string;

  @Prop()
  website?: string;

  @Prop()
  bannerUrl?: string;

  @Prop({
    type: [
      {
        name: { type: String },
        level: { type: String, default: 'Fluent' },
        progress: { type: Number, default: 90 },
      },
    ],
    _id: false,
    default: [],
  })
  languages: { name: string; level: string; progress: number }[];

  @Prop({
    type: [
      {
        role: String,
        company: String,
        period: String,
        desc: String,
      },
    ],
    _id: false,
    default: [],
  })
  experience: {
    role: string;
    company: string;
    period: string;
    desc: string;
  }[];

  @Prop({
    type: [
      {
        title: String,
        issuer: String,
        year: String,
      },
    ],
    _id: false,
    default: [],
  })
  certifications: {
    title: string;
    issuer: string;
    year: string;
  }[];

  @Prop({
    type: {
      degree: { type: String, default: '' },
      university: { type: String, default: '' },
      classOf: { type: String, default: '' },
    },
    _id: false,
    default: {},
  })
  education?: {
    degree: string;
    university: string;
    classOf: string;
  };

  @Prop({ type: [String], default: [] })
  interests: string[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceProject' }],
    default: [],
  })
  savedProjects: mongoose.Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Gig' }],
    default: [],
  })
  savedGigs: mongoose.Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  savedSellers: mongoose.Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  blockedUsers: mongoose.Types.ObjectId[];

  @Prop({ type: RefundAccountSchema, default: undefined })
  refundAccount?: {
    accountType: 'upi' | 'bank';
    upiId?: string;
    accountNumber?: string;
    ifsc?: string;
    bankName?: string;
    holderName?: string;
  };

  @Prop({
    type: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      messages: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
      calls: { type: Boolean, default: true },
      activity: { type: MongooseSchema.Types.Mixed, default: true },
      freelance: { type: MongooseSchema.Types.Mixed, default: true },
      security: { type: MongooseSchema.Types.Mixed, default: true },
    },
    default: {
      channels: { email: false, push: false, sms: true },
      activity: { mentionsAndTags: true, directMessages: true },
      freelance: { orderUpdates: true, contractAlerts: true },
      security: { securityAndLoginAlerts: true },
    },
    _id: false,
  })
  notificationPreferences: any;

  @Prop({
    type: {
      theme: {
        type: String,
        enum: ['Light', 'Dark', 'System'],
        default: 'System',
      },
      language: { type: String, default: 'English (US)' },
      /** ISO 639-1 language code (e.g. 'en', 'de', 'hi'). Kept in sync with
       *  the `language` display string by users.service.ts on every update.
       *  This is the field read by next-intl's cookie-based locale resolver.
       */
      preferredLanguage: { type: String, default: 'en' },
      currency: { type: String, default: 'INR' },
      timezone: { type: String, default: 'auto' },
      region: { type: String, default: 'India (INR, GST)' },
      experimentalFeatures: { type: Boolean, default: false },
    },
    default: {
      theme: 'System',
      language: 'English (US)',
      preferredLanguage: 'en',
      currency: 'INR',
      timezone: 'auto',
      region: 'India (INR, GST)',
      experimentalFeatures: false,
    },
    _id: false,
  })
  globalPreferences: any;

  @Prop({
    type: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private', 'connections'],
        default: 'public',
      },
      showCertificates: { type: Boolean, default: true },
      showOnline: { type: Boolean, default: true },
      showEmail: { type: Boolean, default: false },
      showPhone: { type: Boolean, default: false },
    },
    default: {
      profileVisibility: 'public',
      showCertificates: true,
      showOnline: true,
      showEmail: false,
      showPhone: false,
    },
    _id: false,
  })
  privacySettings: any;

  @Prop({ type: [String], default: [] })
  recentSearches: string[];

  @Prop({ type: [String], default: [] })
  recentGlobalSearches: string[];

  @Prop({ type: [String], default: [] })
  fcmTokens?: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleteRequested: boolean;

  @Prop()
  deleteRequestedAt?: Date;

  @Prop({
    type: [
      {
        type: { type: String, enum: ['bank', 'upi', 'paypal'], required: true },
        label: { type: String, required: true },
        details: { type: String, required: true },
        isDefault: { type: Boolean, default: false },
      },
    ],
    default: [],
    _id: false,
  })
  paymentMethods: {
    type: string;
    label: string;
    details: string;
    isDefault: boolean;
  }[];

  @Prop({
    type: {
      github: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' },
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
    },
    default: {},
    _id: false,
  })
  socialLinks?: {
    github?: string;
    linkedin?: string;
    twitter?: string;
    facebook?: string;
    instagram?: string;
  };

  @Prop({ type: Boolean, default: false })
  isVerified?: boolean;

  @Prop({
    type: String,
    enum: ['NONE', 'PENDING', 'VERIFIED', 'REJECTED'],
    default: 'NONE',
  })
  freelancerVerificationStatus?: string;

  @Prop({
    type: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
    _id: false,
  })
  verificationDocuments?: { name: string; url: string; uploadedAt: Date }[];

  @Prop({
    type: [
      {
        action: { type: String, required: true },
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
    default: [],
    _id: false,
  })
  verificationTimeline?: { action: string; by: mongoose.Types.ObjectId; at: Date; note?: string }[];
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ createdAt: -1 });
// UserSchema.index({ roles: 1 }); // Already indexed in @Prop decorator

// Ensure getters work for fields that don't have them in the class definition if needed
UserSchema.path('phoneNumber').get((val: string) => decrypt(val));
UserSchema.path('googleId').get((val: string) => decrypt(val));

UserSchema.virtual('name').get(function (this: UserDocument) {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`.trim();
  }
  return this.firstName || this.lastName || '';
});

// Middleware to handle encryption and hashing before saving
UserSchema.pre('save', function (this: UserDocument) {
  const user = this;

  if (user.isModified('email')) {
    const plainEmail = user.email;
    if (plainEmail) {
      user.emailHash = blindIndex(plainEmail);
      user.email = encrypt(plainEmail);

      if (!user.username) {
        user.username = plainEmail
          .split('@')[0]
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
      }
    }
  }

  if (user.isModified('phoneNumber')) {
    const plainPhone = user.phoneNumber;
    if (plainPhone) {
      user.phoneHash = blindIndex(plainPhone);
      user.phoneNumber = encrypt(plainPhone);
    } else {
      user.phoneHash = undefined;
    }
  }

  if (user.isModified('googleId')) {
    const plainGoogleId = user.googleId;
    if (plainGoogleId) {
      user.googleIdHash = blindIndex(plainGoogleId);
      user.googleId = encrypt(plainGoogleId);
    } else {
      user.googleIdHash = undefined;
    }
  }
});

UserSchema.pre(['findOneAndUpdate', 'updateMany'], async function () {
  const update = this.getUpdate() as any;
  if (!update) return;

  const processFields = (obj: any) => {
    if (obj.email) {
      obj.emailHash = blindIndex(obj.email);
      obj.email = encrypt(obj.email);
    }
    if (obj.phoneNumber) {
      obj.phoneHash = blindIndex(obj.phoneNumber);
      obj.phoneNumber = encrypt(obj.phoneNumber);
    }
    if (obj.googleId) {
      obj.googleIdHash = blindIndex(obj.googleId);
      obj.googleId = encrypt(obj.googleId);
    }
  };

  processFields(update);
  if (update.$set) processFields(update.$set);
});
