import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ProposalDocument = Proposal & Document;

export enum ProposalStatus {
  PENDING = 'pending',
  SHORTLISTED = 'shortlisted',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  WITHDRAWN = 'withdrawn',
}

@Schema({ _id: false })
export class ProposedMilestone {
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) amount: number;
  @Prop({ required: true }) durationDays: number;
}
const ProposedMilestoneSchema = SchemaFactory.createForClass(ProposedMilestone);

@Schema({ timestamps: true })
export class Proposal {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceProject',
    required: true,
  })
  projectId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  freelancerId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true }) bidAmount: number;
  @Prop({ required: true }) estimatedDays: number;
  @Prop({ required: true, maxlength: 2000 }) coverLetter: string;

  @Prop({ type: [ProposedMilestoneSchema], default: [] })
  milestones: ProposedMilestone[];

  @Prop({ type: [String], default: [] })
  attachments: string[];

  @Prop({
    type: [{ title: String, url: String }],
    default: [],
    _id: false,
  })
  links: { title: string; url: string }[];

  @Prop({ enum: ProposalStatus, default: ProposalStatus.PENDING })
  status: string;
}

export const ProposalSchema = SchemaFactory.createForClass(Proposal);
ProposalSchema.index({ projectId: 1, freelancerId: 1 }, { unique: true });
ProposalSchema.index({ projectId: 1, status: 1 }); // For clients viewing project bids
ProposalSchema.index({ freelancerId: 1, status: 1 }); // For sellers viewing their bid history
