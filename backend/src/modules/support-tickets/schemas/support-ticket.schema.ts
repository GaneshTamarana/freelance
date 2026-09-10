import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SupportTicketDocument = SupportTicket & Document;

@Schema({ timestamps: true })
export class SupportTicket {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  category: string;

  @Prop({ required: true })
  message: string;

  @Prop({ enum: ['email', 'chat'], required: true })
  type: string;

  @Prop({ enum: ['open', 'pending', 'resolved', 'closed'], default: 'open' })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  assignedTo?: Types.ObjectId;

  @Prop({ type: Array })
  history: Array<{
    status: string;
    note: string;
    changedBy: Types.ObjectId;
    at: Date;
  }>;
}

export const SupportTicketSchema = SchemaFactory.createForClass(SupportTicket);
