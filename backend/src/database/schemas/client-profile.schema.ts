import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ClientProfileDocument = ClientProfile & Document;

@Schema({ timestamps: true })
export class ClientProfile {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: MongooseSchema.Types.ObjectId;

  // ── Company / Organisation Identity ────────────────────────────────────
  @Prop() companyName?: string;
  @Prop() companyWebsite?: string;
  @Prop() companyLogo?: string;
  @Prop() bannerUrl?: string;
  @Prop() industry?: string;
  @Prop() aboutCompany?: string;
  @Prop() gstin?: string;
  @Prop() pan?: string;
  @Prop() billingAddress?: string;
  @Prop() savedPayment?: string;
  @Prop() location?: string;
  @Prop() timezone?: string;
  @Prop() contactPerson?: string;
  @Prop() phone?: string;
  @Prop() workingHoursStart?: string;
  @Prop() workingHoursEnd?: string;
  @Prop() workingDays?: string;
  @Prop({ type: [String], default: [] }) communicationMethods?: string[];
  @Prop() meetingAvailability?: string;
  @Prop() contractType?: string;
  @Prop() preferredResponseTime?: string;
  @Prop({ type: [String], default: [] }) whyFreelancersLove?: string[];
  @Prop() preferredFreelancerLevel?: string;
  @Prop() budgetRange?: string;
  @Prop({ type: [String], default: [] }) preferredSkills?: string[];

  // ── Profile & Privacy Preferences (Migrated to ClientProfileSchema) ───────
  @Prop({ type: String, enum: ['public', 'private'], default: 'public' })
  profileVisibility?: string;

  @Prop({ type: String, enum: ['public', 'private'], default: 'public' })
  portfolioVisibility?: string;

  @Prop({ type: Boolean, default: false })
  showEmail?: boolean;

  @Prop({ type: Boolean, default: false })
  showPhone?: boolean;

  @Prop({ type: Boolean, default: true })
  showOnline?: boolean;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  socialLinks?: any;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  privacySettings?: any;

  @Prop({ type: [String], default: [] })
  blockedUsers?: string[];

  @Prop({
    type: String,
    enum: ['NONE', 'PENDING', 'VERIFIED', 'REJECTED'],
    default: 'NONE',
  })
  employerVerificationStatus: string;

  @Prop({ default: false }) isVerifiedEmployer: boolean;

  // ── Freelance Marketplace Activity ─────────────────────────────────────
  @Prop({ default: 0 }) totalProjectsPosted: number;
  @Prop({ default: 0 }) totalSpent: number;
  @Prop({ default: 0 }) completedProjects: number;
  @Prop({ default: 0 }) cancelledProjects: number;

  // ── Onboarding ──────────────────────────────────────────────────────────
  @Prop({
    type: {
      profileComplete: { type: Boolean, default: false },
    },
    _id: false,
    default: {},
  })
  onboarding: {
    profileComplete: boolean;
  };
}

export const ClientProfileSchema = SchemaFactory.createForClass(ClientProfile);
ClientProfileSchema.index({ userId: 1 }, { unique: true });
