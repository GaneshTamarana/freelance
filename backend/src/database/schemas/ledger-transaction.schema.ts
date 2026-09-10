import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type LedgerTransactionDocument = LedgerTransaction & Document;

export enum LedgerAccountType {
  CLIENT_CLEARING = 'CLIENT_CLEARING',     // Inbound client deposits
  ESCROW_ACCOUNT = 'ESCROW_ACCOUNT',       // Funds held in platform custody
  SELLER_PAYABLE = 'SELLER_PAYABLE',       // Seller earnings (cleared/uncleared)
  PLATFORM_REVENUE = 'PLATFORM_REVENUE',   // Platform fees retained
  GATEWAY_CLEARING = 'GATEWAY_CLEARING',   // Outbound bank/UPI transfers
}

export enum LedgerDirection {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

export enum LedgerTransactionType {
  ESCROW_CREDIT = 'escrow_credit', // Client pays into escrow
  ESCROW_DEBIT = 'escrow_debit',   // Money leaves escrow (for payout or refund)
  SELLER_PAYOUT = 'seller_payout', // Money added to seller wallet (3-day hold)
  WALLET_CREDIT = 'wallet_credit', // Funds cleared into available wallet balance
  WALLET_DEBIT = 'wallet_debit',   // Seller initiates a withdrawal to bank/UPI
  FEE_DEDUCTION = 'fee_deduction', // Platform fee (10%)
  REFUND = 'refund',               // Money returned to client on cancellation
  PAYOUT_REVERSAL = 'payout_reversal', // Payout reversed by bank, restoring available balance
}

@Schema({ timestamps: true })
export class LedgerTransaction {
  @Prop({ type: String, index: true })
  financialEventId?: string; // Immutable accounting event ID tying multi-leg entries together

  @Prop({ type: String, enum: LedgerAccountType, index: true })
  accountId?: string; // CLIENT_CLEARING | ESCROW_ACCOUNT | SELLER_PAYABLE | PLATFORM_REVENUE | GATEWAY_CLEARING

  @Prop({ type: String, enum: LedgerDirection })
  direction?: string; // DEBIT | CREDIT

  @Prop({ type: Number, index: true })
  amountPaise?: number; // Authoritative integer paise (e.g. 1000000 paise = ₹10,000)

  @Prop({ type: String, index: true })
  idempotencyKey?: string; // Request-level deduplication key (e.g. x-razorpay-event-id, X-Payout-Idempotency)

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: MongooseSchema.Types.ObjectId; // Who this transaction belongs to

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceOrder', index: true })
  orderId?: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Contract', index: true })
  contractId?: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, enum: LedgerTransactionType })
  type: string;

  @Prop({ required: true })
  amount: number; // Backward-compatible Rupees (amountPaise / 100)

  @Prop({ required: true, default: 'INR' })
  currency: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Object })
  metadata?: Record<string, any>; // For storing Razorpay details, payout IDs, etc.

  @Prop()
  clearsAt?: Date; // For pending payments (e.g. 3-day hold)

  @Prop({ default: true })
  isCleared: boolean; // False if pending clearance
}

export const LedgerTransactionSchema =
  SchemaFactory.createForClass(LedgerTransaction);

LedgerTransactionSchema.index({ userId: 1, createdAt: -1 });
LedgerTransactionSchema.index({ orderId: 1 });
LedgerTransactionSchema.index({ financialEventId: 1 });
LedgerTransactionSchema.index({ idempotencyKey: 1 });
