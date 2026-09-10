import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type WorkroomMessageDocument = WorkroomMessage & Document;

@Schema({ timestamps: true })
export class WorkroomMessage {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Workroom', required: true, index: true })
  workroomId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  senderId: Types.ObjectId;

  @Prop({ type: String, enum: ['TEXT', 'FILE', 'SYSTEM'], default: 'TEXT' })
  type: string;

  @Prop({ required: true })
  content: string;

  createdAt: Date;
  updatedAt: Date;
}

export const WorkroomMessageSchema = SchemaFactory.createForClass(WorkroomMessage);
WorkroomMessageSchema.index({ workroomId: 1, createdAt: -1 });
