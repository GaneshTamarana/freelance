import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserSessionDocument = UserSession & Document;

@Schema({ timestamps: true })
export class UserSession {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  sessionId: string;

  @Prop({ default: 'Unknown Device' })
  deviceName: string;

  @Prop({ default: '' })
  userAgent: string;

  @Prop({ default: 'Unknown' })
  location: string;

  @Prop({ default: 'Unknown' })
  ip: string;

  @Prop({ default: Date.now })
  lastActive: Date;

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const UserSessionSchema = SchemaFactory.createForClass(UserSession);

// Index for security audits: find all sessions for a user
UserSessionSchema.index({ userId: 1, lastActive: -1 });

// Compound unique index used by the upsert: one row per user+device
UserSessionSchema.index({ userId: 1, userAgent: 1 }, { unique: true, sparse: false });

// TTL Index: Automatically remove sessions after 30 days of inactivity
UserSessionSchema.index({ lastActive: 1 }, { expireAfterSeconds: 2592000 });
