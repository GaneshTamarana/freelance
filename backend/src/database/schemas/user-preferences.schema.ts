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
        commentsAndLikes: { type: Boolean, default: true },
        mentionsAndTags: { type: Boolean, default: true },
        directMessages: { type: Boolean, default: true },
      },
      learning: {
        courseUpdatesAndDeadlines: { type: Boolean, default: true },
      },
      jobs: {
        jobAndInterviewAlerts: { type: Boolean, default: true },
        interviewVideoCalls: { type: Boolean, default: true },
      },
      aiRecommendations: {
        aiAndCareerSuggestions: { type: Boolean, default: true },
      },
      security: {
        securityAndLoginAlerts: { type: Boolean, default: true },
      },
    },
    default: {
      channels: { email: false, push: false, sms: true },
      activity: { commentsAndLikes: true, mentionsAndTags: true, directMessages: true },
      learning: { courseUpdatesAndDeadlines: true },
      jobs: { jobAndInterviewAlerts: true, interviewVideoCalls: true },
      aiRecommendations: { aiAndCareerSuggestions: true },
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
      showCourses: { type: Boolean, default: true },
      showCertificates: { type: Boolean, default: true },
      clientProfile: { type: MongooseSchema.Types.Mixed },
    },
    default: {
      profileVisibility: 'public',
      showCourses: true,
      showCertificates: true,
      clientProfile: {},
    },
    _id: false,
  })
  privacy: any;

  @Prop({
    type: {
      careerSuggestions: { type: Boolean, default: true },
      courseRecommendations: { type: Boolean, default: true },
      learningInsights: { type: Boolean, default: true },
    },
    default: {
      careerSuggestions: true,
      courseRecommendations: true,
      learningInsights: true,
    },
    _id: false,
  })
  ai: any;
}

export const UserPreferencesSchema =
  SchemaFactory.createForClass(UserPreferences);
