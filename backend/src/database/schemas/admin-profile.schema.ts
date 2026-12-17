import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type AdminProfileDocument = AdminProfile & Document;

@Schema({ timestamps: true })
export class AdminProfile {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: MongooseSchema.Types.ObjectId;

  @Prop()
  displayName?: string;

  @Prop()
  avatar?: string;

  @Prop({ default: 'Platform Administrator' })
  title?: string;

  @Prop({ default: 'Operations' })
  department?: string;

  @Prop({ default: false })
  isSuperAdmin: boolean;

  @Prop({ type: [String], default: [] })
  permissions: string[];

  @Prop({ type: [String], default: [] })
  assignedRegions: string[];

  @Prop()
  notes?: string;

  @Prop()
  lastActiveAt?: Date;

  @Prop({ default: true })
  isActive: boolean;
}

export const AdminProfileSchema = SchemaFactory.createForClass(AdminProfile);
AdminProfileSchema.index({ userId: 1 }, { unique: true });
