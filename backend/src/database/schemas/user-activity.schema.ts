import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type UserActivityDocument = UserActivity & Document;

@Schema({ timestamps: true })
export class UserActivity {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: [
      {
        courseId: {
          type: MongooseSchema.Types.ObjectId,
          ref: 'Course',
          required: true,
        },
        price: { type: Number },
        title: { type: String },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
    _id: false,
  })
  cart: any[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Course' }],
    default: [],
  })
  wishlist: Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Gig' }],
    default: [],
  })
  savedGigs: Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Job' }],
    default: [],
  })
  savedJobs: Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  blockedUsers: Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  closeFriends: Types.ObjectId[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  mutedStoryUsers: Types.ObjectId[];

  @Prop({
    type: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastActiveDate: { type: Date },
    },
    default: { current: 0, longest: 0 },
    _id: false,
  })
  streak: any;
}

export const UserActivitySchema = SchemaFactory.createForClass(UserActivity);
