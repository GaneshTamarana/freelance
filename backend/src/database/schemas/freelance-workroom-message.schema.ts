import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type FreelanceWorkroomMessageDocument = FreelanceWorkroomMessage &
  Document;

@Schema({ _id: false })
export class DeliveryFile {
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) url: string;
  @Prop({ required: false, default: 'Attachment' }) size: string;
  @Prop({ required: false, default: 'file' }) type: string;
}
const DeliveryFileSchema = SchemaFactory.createForClass(DeliveryFile);

@Schema({ timestamps: true })
export class FreelanceWorkroomMessage {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceOrder',
    required: true,
    index: true,
  })
  orderId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true }) senderId: string;
  @Prop({ required: true }) senderName: string;
  @Prop({ required: true, enum: ['client', 'freelancer', 'system'] })
  role: string;
  @Prop({ required: false, default: '' }) text: string;

  @Prop({ type: [DeliveryFileSchema], default: [] })
  attachments: DeliveryFile[];

  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  milestoneId?: MongooseSchema.Types.ObjectId;
}

export const FreelanceWorkroomMessageSchema = SchemaFactory.createForClass(
  FreelanceWorkroomMessage,
);
FreelanceWorkroomMessageSchema.index({ orderId: 1, createdAt: -1 });
