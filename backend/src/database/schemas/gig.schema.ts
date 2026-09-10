import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type GigDocument = Gig & Document;

export enum GigStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  PAUSED = 'paused',
  DELETED = 'deleted',
}

@Schema({ _id: false })
export class GigPackage {
  @Prop({ required: true }) name: string;
  @Prop() description: string;
  @Prop() price: number;
  @Prop() deliveryDays: number;
  @Prop({ default: '1' }) revisions: string;
  @Prop({ type: [String], default: [] }) features: string[];
}
const GigPackageSchema = SchemaFactory.createForClass(GigPackage);

@Schema({ _id: false })
export class GigFaq {
  @Prop({ required: true }) question: string;
  @Prop({ required: true }) answer: string;
}
const GigFaqSchema = SchemaFactory.createForClass(GigFaq);

@Schema({ timestamps: true })
export class Gig {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  sellerId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, maxlength: 150 }) title: string;
  @Prop({ required: true }) description: string;
  @Prop({ required: true }) category: string;
  @Prop() subCategory?: string;
  @Prop({ type: [String], default: [] }) tags: string[];
  @Prop({ type: [String], default: [] }) images: string[];
  @Prop() videoUrl?: string;
  @Prop({ enum: ['image', 'video'], default: 'image' }) coverMediaType?: string;

  @Prop({ type: GigPackageSchema, required: true }) basicPackage: GigPackage;
  @Prop({ type: GigPackageSchema, required: false })
  standardPackage?: GigPackage;
  @Prop({ type: GigPackageSchema, required: false })
  premiumPackage?: GigPackage;

  @Prop({ type: [GigFaqSchema], default: [] }) faqs: GigFaq[];
  @Prop() requirements?: string;

  @Prop({ enum: GigStatus, default: GigStatus.DRAFT }) status: string;

  @Prop({ default: 0 }) rating: number;
  @Prop({ default: 0 }) reviewCount: number;
  @Prop({ default: 0 }) orderCount: number;
  @Prop({ default: 0 }) views: number;
}

export const GigSchema = SchemaFactory.createForClass(Gig);
GigSchema.index(
  { title: 'text', tags: 'text', description: 'text' },
  { weights: { title: 10, tags: 5, description: 1 } },
);
GigSchema.index({ category: 1, status: 1 });
GigSchema.index({ sellerId: 1, status: 1 }); // For seller dashboard listings
GigSchema.index({ category: 1, rating: -1 }); // For optimized discovery sorting
GigSchema.index({ status: 1, orderCount: -1 }); // For trending gigs
GigSchema.index({ tags: 1 });
GigSchema.index({ createdAt: -1 }); // For "Newest" sort
