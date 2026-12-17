import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type UserPreferencesDocument = UserPreferences & Document;

@Schema({ timestamps: true })
export class UserPreferences {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: {
      channels: {
        email: { type: Boolean, default: false },
        push: { type: Boolean, default: false },
        sms: { type: Boolean, default: true },
      },
      activity: {
        mentionsAndTags: { type: Boolean, default: true },
        directMessages: { type: Boolean, default: true },
      },
      freelance: {
        orderUpdates: { type: Boolean, default: true },
        contractAlerts: { type: Boolean, default: true },
      },
      security: {
        securityAndLoginAlerts: { type: Boolean, default: true },
      },
    },
    default: {
      channels: { email: false, push: false, sms: true },
      activity: { mentionsAndTags: true, directMessages: true },
      freelance: { orderUpdates: true, contractAlerts: true },
      security: { securityAndLoginAlerts: true },
    },
    _id: false,
  })
  notifications: any;

  @Prop({
    type: {
      theme: {
        type: String,
        enum: ['Light', 'Dark', 'System'],
        default: 'System',
      },
      language: { type: String, default: 'English (US)' },
      currency: { type: String, default: 'INR' },
      timezone: { type: String, default: 'auto' },
    },
    default: {
      theme: 'System',
      language: 'English (US)',
      currency: 'INR',
      timezone: 'auto',
    },
    _id: false,
  })
  global: any;

  @Prop({
    type: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private', 'connections'],
        default: 'public',
      },
      showCertificates: { type: Boolean, default: true },
    },
    default: {
      profileVisibility: 'public',
      showCertificates: true,
    },
    _id: false,
  })
  privacy: any;
}

export const UserPreferencesSchema =
  SchemaFactory.createForClass(UserPreferences);
