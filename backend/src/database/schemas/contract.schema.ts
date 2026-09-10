import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type ContractDocument = Contract & Document;

export enum ContractStatus {
  PENDING = 'PENDING',       // Accepted but not yet paid (Awaiting Funding)
  ACTIVE = 'ACTIVE',         // Escrow confirmed, work in progress
  COMPLETED = 'COMPLETED',   // Delivery approved, funds released
  CANCELLED = 'CANCELLED',   // Terminated before completion
}

export enum ContractType {
  FIXED = 'FIXED',
}

export enum ContractSource {
  PROJECT = 'PROJECT',
  GIG = 'GIG',
  CUSTOM_OFFER = 'CUSTOM_OFFER',
}

@Schema({ _id: false })
export class FeePolicySnapshot {
  @Prop({ default: '2026-08' }) policyVersion: string;
  @Prop({ default: 0.05 }) platformFeeRate: number; // 5% Platform Fee
  @Prop({ default: 0.18 }) taxRate: number;         // 18% GST on platform fee
}
export const FeePolicySnapshotSchema = SchemaFactory.createForClass(FeePolicySnapshot);

@Schema({ _id: false })
export class OrthogonalStates {
  @Prop({ default: 'ACTIVE' }) contractStatus: string;       // DRAFT | AWAITING_FUNDING | ACTIVE | COMPLETED | CANCELLED
  @Prop({ default: 'IN_PROGRESS' }) workStatus: string;      // NOT_STARTED | IN_PROGRESS | DELIVERY_SUBMITTED | REVISION_REQUESTED | APPROVED
  @Prop({ default: 'FUNDED' }) financialStatus: string;      // UNFUNDED | FUNDED | PARTIALLY_RELEASED | FULLY_RELEASED | REFUNDED
  @Prop({ default: 'NONE' }) disputeStatus: string;          // NONE | OPENED | UNDER_MEDIATION | RESOLVED
}
export const OrthogonalStatesSchema = SchemaFactory.createForClass(OrthogonalStates);

@Schema({ _id: false })
export class ContractAmendment {
  @Prop({ required: true }) amendmentNumber: string;         // e.g. "AMD-001"
  @Prop({ required: true }) description: string;
  @Prop({ default: 0 }) priceDelta: number;                  // Positive or negative adjustment in INR
  @Prop({ default: 0 }) deadlineDaysDelta: number;           // Extension in days
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true }) proposedBy: Types.ObjectId;
  @Prop({ default: 'APPROVED' }) status: string;             // PROPOSED | APPROVED | REJECTED
  @Prop({ default: Date.now }) proposedAt: Date;
  @Prop() approvedAt?: Date;
}
export const ContractAmendmentSchema = SchemaFactory.createForClass(ContractAmendment);

@Schema({ _id: false })
export class LedgerEntry {
  @Prop({ required: true }) entryId: string;                 // e.g. "LEDG-8D92A"
  @Prop({ required: true }) type: string;                    // ESCROW_FUNDING | ESCROW_HOLD | MILESTONE_RELEASE | PLATFORM_FEE | TAX_GST | REFUND | PAYOUT
  @Prop({ required: true }) amount: number;                  // Stored in INR (Rupees)
  @Prop({ default: 'INR' }) currency: string;
  @Prop({ required: true, enum: ['CREDIT', 'DEBIT'] }) direction: string;
  @Prop({ default: 'RAZORPAY' }) provider: string;
  @Prop() providerTransactionId?: string;
  @Prop() idempotencyKey?: string;
  @Prop({ default: Date.now }) createdAt: Date;
  @Prop({ type: Object }) metadata?: Record<string, any>;
}
export const LedgerEntrySchema = SchemaFactory.createForClass(LedgerEntry);

@Schema({ _id: false })
export class ContractDomainEvent {
  @Prop({ required: true }) eventId: string;
  @Prop({ required: true }) eventType: string;               // ContractCreated | ContractFunded | WorkroomActivated | MilestoneSubmitted | MilestoneApproved | EscrowReleased | ContractAmended
  @Prop({ required: true }) title: string;
  @Prop() description?: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' }) actorId?: Types.ObjectId;
  @Prop() actorRole?: string;
  @Prop({ default: Date.now }) timestamp: Date;
  @Prop({ type: Object }) metadata?: Record<string, any>;
}
export const ContractDomainEventSchema = SchemaFactory.createForClass(ContractDomainEvent);

@Schema({ _id: false })
class ContractSnapshot {
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) description: string;
  @Prop() requirements?: string;
  @Prop() deliverables?: string;
  @Prop({ type: [String], default: [] }) attachments?: string[];
}
const ContractSnapshotSchema = SchemaFactory.createForClass(ContractSnapshot);

@Schema({ _id: false })
class ContractMetadata {
  @Prop({ default: '1.0.0' }) platformVersion: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;
  @Prop() notes?: string;
}
const ContractMetadataSchema = SchemaFactory.createForClass(ContractMetadata);

@Schema({ timestamps: true })
export class Contract {
  @Prop({ required: true, unique: true })
  contractNumber: string;

  @Prop({ default: '1.0' })
  version: string;

  @Prop()
  canonicalHash?: string; // SHA-256 integrity hash of canonical terms

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceProject' })
  projectId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Proposal' })
  proposalId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Gig' })
  gigId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  clientId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  freelancerId: Types.ObjectId;

  @Prop({ required: true, enum: ContractStatus, default: ContractStatus.PENDING })
  status: string;

  @Prop({ type: OrthogonalStatesSchema, default: () => ({}) })
  orthogonalStates: OrthogonalStates;

  @Prop({ required: true, enum: ContractType, default: ContractType.FIXED })
  contractType: string;

  @Prop({ required: true, enum: ContractSource, default: ContractSource.PROJECT })
  sourceType: string;

  @Prop({ required: true })
  contractTitle: string;

  @Prop({ required: true })
  agreedPrice: number; // Stored in INR (Rupees)

  @Prop({ default: 'INR' })
  currency: string;

  @Prop({ required: true })
  agreedDeadline: Date;

  @Prop({ type: FeePolicySnapshotSchema, default: () => ({}) })
  feePolicySnapshot: FeePolicySnapshot;

  @Prop({ type: ContractSnapshotSchema, required: true })
  snapshot: ContractSnapshot;

  @Prop({ type: [ContractAmendmentSchema], default: [] })
  amendments: ContractAmendment[];

  @Prop({ type: [LedgerEntrySchema], default: [] })
  ledgerEntries: LedgerEntry[];

  @Prop({ type: [ContractDomainEventSchema], default: [] })
  domainEvents: ContractDomainEvent[];

  @Prop({ type: ContractMetadataSchema })
  metadata?: ContractMetadata;

  @Prop({ default: false })
  isArchived: boolean;

  @Prop()
  archivedAt?: Date;

  @Prop() acceptedAt?: Date;
  @Prop() startedAt?: Date;
  @Prop() completedAt?: Date;
  @Prop() cancelledAt?: Date;
  @Prop() expiresAt?: Date;
}

export const ContractSchema = SchemaFactory.createForClass(Contract);

ContractSchema.index({ clientId: 1, status: 1 });
ContractSchema.index({ freelancerId: 1, status: 1 });
ContractSchema.index({ status: 1, createdAt: -1 });
ContractSchema.index({ status: 1, expiresAt: 1 });
ContractSchema.index({ projectId: 1 }, { sparse: true });
ContractSchema.index({ gigId: 1 }, { sparse: true });
ContractSchema.index({ proposalId: 1 }, { sparse: true });
ContractSchema.index({ isArchived: 1 });
