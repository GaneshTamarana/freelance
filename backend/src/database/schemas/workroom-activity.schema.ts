import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type WorkroomActivityDocument = WorkroomActivity & Document;

@Schema({ timestamps: true })
export class WorkroomActivity {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Workroom', required: true, index: true })
  workroomId: Types.ObjectId;

  @Prop({ type: String, enum: ['CONTRACT_CREATED', 'MESSAGE_SENT', 'SYSTEM'], required: true })
  type: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  actorId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  metadata: Record<string, any>;

  createdAt: Date;
  updatedAt: Date;
}

export const WorkroomActivitySchema = SchemaFactory.createForClass(WorkroomActivity);
WorkroomActivitySchema.index({ workroomId: 1, createdAt: -1 });
