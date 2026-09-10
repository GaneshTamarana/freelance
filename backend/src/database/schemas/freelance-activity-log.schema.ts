import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelanceActivityLogDocument = FreelanceActivityLog & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class FreelanceActivityLog {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceOrder',
    required: true,
    index: true,
  })
  orderId: MongooseSchema.Types.ObjectId;

  @Prop({
    required: true,
    enum: ['system', 'message', 'delivery', 'milestone', 'revision', 'payment'],
  })
  type: string;

  @Prop({ required: true }) text: string;
  @Prop() user?: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  milestoneId?: MongooseSchema.Types.ObjectId;
}

export const FreelanceActivityLogSchema =
  SchemaFactory.createForClass(FreelanceActivityLog);
FreelanceActivityLogSchema.index({ orderId: 1, createdAt: -1 });
