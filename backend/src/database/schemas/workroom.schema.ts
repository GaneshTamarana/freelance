import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type WorkroomDocument = Workroom & Document;

@Schema({ timestamps: true })
export class Workroom {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceOrder', required: true, unique: true, index: true })
  orderId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Proposal', required: true })
  proposalId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  clientId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  freelancerId: Types.ObjectId;

  @Prop({ type: String, default: 'active', index: true })
  status: string; // 'active' | 'archived' | 'completed'

  createdAt: Date;
  updatedAt: Date;
}

export const WorkroomSchema = SchemaFactory.createForClass(Workroom);
WorkroomSchema.index({ clientId: 1, freelancerId: 1 });
