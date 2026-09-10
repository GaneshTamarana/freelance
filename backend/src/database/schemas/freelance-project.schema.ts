import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelanceProjectDocument = FreelanceProject & Document;

export enum ProjectStatus {
  OPEN = 'open',
  IN_REVIEW = 'in_review',
  AWARDED = 'awarded',
  CLOSED = 'closed',
  PAUSED = 'paused',
}

export enum ProjectType {
  FIXED = 'fixed',
  HOURLY = 'hourly',
  MILESTONE = 'milestone',
}

@Schema({ timestamps: true })
export class FreelanceProject {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  clientId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true }) title: string;
  @Prop({ required: true }) description: string;
  @Prop({ required: true }) category: string;
  @Prop() subCategory?: string;

  @Prop({ type: [String], default: [] }) skillsRequired: string[];

  @Prop({ required: true }) budgetMin: number;
  @Prop({ required: true }) budgetMax: number;

  @Prop({ enum: ProjectType, default: ProjectType.FIXED }) budgetType: string;
  @Prop() durationDays?: number;

  @Prop({
    type: { value: String, unit: String },
    _id: false,
  })
  deadline?: { value: string; unit: string };

  @Prop({ enum: ProjectStatus, default: ProjectStatus.OPEN }) status: string;
  @Prop({ default: 'Intermediate' }) experienceLevel: string;
  @Prop({ default: false }) isRemote: boolean;
  @Prop({ default: 0 }) proposalCount: number;
  @Prop({ default: 1 }) vacancies: number;
  @Prop({ default: 0 }) viewCount: number;
  @Prop({ type: Date }) lastViewedAt?: Date;

  @Prop({ type: [String], default: [] }) attachments: string[];
  @Prop({ type: [String], default: [] }) links: string[];

  // Preferences and Scheduling
  @Prop() startDate?: string;
  @Prop({ default: 'public' }) visibility?: string;
  @Prop() preferredLocation?: string;
  @Prop() availability?: string;
  @Prop() genderPreference?: string;
  @Prop() countryPreference?: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  awardedFreelancerId?: MongooseSchema.Types.ObjectId;
}

export const FreelanceProjectSchema =
  SchemaFactory.createForClass(FreelanceProject);
FreelanceProjectSchema.index({ title: 'text', description: 'text' });
FreelanceProjectSchema.index({ category: 1, status: 1 });
FreelanceProjectSchema.index({ status: 1, category: 1 }); // For marketplace category aggregation
FreelanceProjectSchema.index({ status: 1, createdAt: -1 }); // For the project feed sort
FreelanceProjectSchema.index({ clientId: 1 });
FreelanceProjectSchema.index({ skillsRequired: 1 }); // For skill-based filtering
FreelanceProjectSchema.index({ status: 1, skillsRequired: 1 }); // For marketplace skills aggregation
