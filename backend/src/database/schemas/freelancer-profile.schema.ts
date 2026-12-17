import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelancerProfileDocument = FreelancerProfile & Document;

export enum FreelancerLevel {
  NEW_SELLER = 'new_seller',
  LEVEL_1 = 'level_1',
  LEVEL_2 = 'level_2',
  TOP_RATED = 'top_rated',
}

@Schema()
export class PortfolioItem {
  @Prop({ required: true }) title: string;
  @Prop() description?: string;
  @Prop({ type: [String], default: [] }) images: string[];
  @Prop() imageUrl?: string;
  @Prop() projectUrl?: string;
  @Prop({ required: true }) category: string;
  @Prop() clientName?: string;
  @Prop() completionDate?: Date;
  @Prop({
    type: [{ label: String, value: String }],
    _id: false,
    default: [],
  })
  metrics: { label: string; value: string }[];
  @Prop({ default: Date.now }) createdAt: Date;
}
const PortfolioItemSchema = SchemaFactory.createForClass(PortfolioItem);

@Schema({ timestamps: true, collection: 'freelancerprofiles' })
export class FreelancerProfile {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  })
  userId: MongooseSchema.Types.ObjectId;

  @Prop() avatar?: string;
  @Prop() bannerUrl?: string;

  @Prop() professionalTitle?: string;
  @Prop() description?: string;
  @Prop({ type: [String], default: [] }) skills: string[];
  @Prop({ type: [String], default: [] }) languages: string[];

  // Freelancer level
  @Prop({ enum: FreelancerLevel, default: FreelancerLevel.NEW_SELLER })
  level: string;

  // Onboarding tracking (3-step gamified flow)
  @Prop({
    type: {
      profileComplete: { type: Boolean, default: false },
      gigCreated: { type: Boolean, default: false },
      firstOrderCompleted: { type: Boolean, default: false },
    },
    _id: false,
    default: {},
  })
  onboarding: {
    profileComplete: boolean;
    gigCreated: boolean;
    firstOrderCompleted: boolean;
  };

  @Prop({ default: 0 }) totalEarnings: number;
  @Prop({ default: 0 }) completedOrders: number;
  @Prop({ default: 0 }) cancelledOrders: number;
  @Prop({ default: 0 }) avgRating: number;
  @Prop({ default: 0 }) reviewCount: number;
  @Prop({ default: 0 }) responseTimeHours: number;
  @Prop() deliveryTime?: number;
  @Prop() startingPrice?: number;
  @Prop({ default: true }) isAvailable: boolean;

  @Prop({
    type: String,
    enum: ['available', 'busy', 'away'],
    default: 'available',
  })
  availabilityStatus: string;

  @Prop() timezone?: string;
  @Prop() introVideo?: string;
  @Prop() introVideoLink?: string;
  @Prop() introVideoCaption?: string;

  @Prop({
    type: [
      {
        school: String,
        degree: String,
        year: String,
      },
    ],
    _id: false,
    default: [],
  })
  education: {
    school: string;
    degree: string;
    year: string;
  }[];

  @Prop({ type: [PortfolioItemSchema], default: [] })
  portfolio: PortfolioItem[];

  @Prop() experienceYears?: number;
  @Prop({ type: [String], default: [] }) companies: string[];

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
      method: { type: String, enum: ['upi', 'bank'] },
      upiId: { type: String },
      accountNumber: { type: String },
      ifsc: { type: String },
      holderName: { type: String },
      updatedAt: { type: Date, default: Date.now },
      razorpayContactId: { type: String },
      razorpayFundAccountId: { type: String },
    },
    _id: false,
  })
  payoutMethod?: {
    method: 'upi' | 'bank';
    upiId?: string;
    accountNumber?: string;
    ifsc?: string;
    holderName?: string;
    updatedAt: Date;
    razorpayContactId?: string;
    razorpayFundAccountId?: string;
  };

  @Prop({
    type: {
      autoWithdrawal: {
        type: String,
        enum: ['Daily', 'Weekly', 'Monthly', 'Manual'],
        default: 'Manual',
      },
      workloadLimit: { type: Number, default: 5 },
      autoResponder: {
        type: String,
        default: 'Thank you for your message. I will get back to you shortly.',
      },
      minOrderValue: { type: Number, default: 0 },
    },
    default: {
      autoWithdrawal: 'Manual',
      workloadLimit: 5,
      autoResponder:
        'Thank you for your message. I will get back to you shortly.',
      minOrderValue: 0,
    },
    _id: false,
  })
  freelanceSettings: {
    autoWithdrawal: string;
    workloadLimit: number;
    autoResponder: string;
    minOrderValue: number;
  };

  @Prop({ default: false })
  deletionRequested?: boolean;

  @Prop()
  deletionRequestedAt?: Date;

  @Prop()
  deletionReason?: string;
}

export const FreelancerProfileSchema =
  SchemaFactory.createForClass(FreelancerProfile);
FreelancerProfileSchema.index({ level: 1 });
FreelancerProfileSchema.index({ level: 1, avgRating: -1 });
FreelancerProfileSchema.index({ isAvailable: 1, availabilityStatus: 1 });
