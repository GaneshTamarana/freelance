import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  LedgerTransaction,
  LedgerTransactionDocument,
  LedgerTransactionType,
  LedgerAccountType,
  LedgerDirection,
} from '../../database/schemas/ledger-transaction.schema.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { SellerProfilesService } from '../seller-profiles/seller-profiles.service.js';

export interface LedgerBatchEntry {
  financialEventId: string;
  accountId: LedgerAccountType;
  direction: LedgerDirection;
  amountPaise: number;
  userId: string;
  orderId?: string;
  contractId?: any;
  type: LedgerTransactionType;
  description: string;
  idempotencyKey?: string;
  clearsAt?: Date;
  isCleared?: boolean;
  metadata?: Record<string, any>;
}

@Injectable()
export class FreelanceLedgerService {
  private readonly logger = new Logger(FreelanceLedgerService.name);
  private readonly rzpBaseUrl = 'https://api.razorpay.com/v1';

  constructor(
    @InjectModel(LedgerTransaction.name)
    private ledgerModel: Model<LedgerTransactionDocument>,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    @InjectConnection() private readonly connection: mongoose.Connection,
    private readonly sellerProfilesService: SellerProfilesService,
  ) {}

  /**
   * Authoritative Double-Entry Batch Recorder.
   * Enforces the zero-sum accounting invariant: sum(Debits) - sum(Credits) === 0.
   */
  async recordTransactionBatch(
    entries: LedgerBatchEntry[],
    session?: mongoose.ClientSession,
  ): Promise<LedgerTransactionDocument[]> {
    if (!entries || entries.length === 0) {
      throw new BadRequestException('Empty ledger transaction batch');
    }

    const eventId = entries[0].financialEventId;
    let totalDebitPaise = 0;
    let totalCreditPaise = 0;

    const documentsToCreate = entries.map((entry) => {
      if (entry.financialEventId !== eventId) {
        throw new BadRequestException(
          `Mismatched financialEventId in batch: ${entry.financialEventId} !== ${eventId}`,
        );
      }
      if (!Number.isInteger(entry.amountPaise) || entry.amountPaise < 0) {
        throw new BadRequestException(
          `amountPaise must be a positive integer: ${entry.amountPaise}`,
        );
      }

      if (entry.direction === LedgerDirection.DEBIT) {
        totalDebitPaise += entry.amountPaise;
      } else if (entry.direction === LedgerDirection.CREDIT) {
        totalCreditPaise += entry.amountPaise;
      } else {
        throw new BadRequestException(`Invalid ledger direction: ${entry.direction}`);
      }

      const rawAmount = entry.direction === LedgerDirection.DEBIT
        ? -(entry.amountPaise / 100)
        : (entry.amountPaise / 100);

      return {
        financialEventId: entry.financialEventId,
        accountId: entry.accountId,
        direction: entry.direction,
        amountPaise: entry.amountPaise,
        idempotencyKey: entry.idempotencyKey,
        userId: new Types.ObjectId(entry.userId),
        orderId: entry.orderId ? new Types.ObjectId(entry.orderId) : undefined,
        contractId: entry.contractId ? new Types.ObjectId(entry.contractId.toString()) : undefined,
        type: entry.type,
        amount: rawAmount,
        currency: 'INR',
        description: entry.description,
        clearsAt: entry.clearsAt,
        isCleared: entry.isCleared !== undefined ? entry.isCleared : true,
        metadata: entry.metadata,
      };
    });

    // Zero-Sum Double-Entry Balancing Invariant Check
    if (totalDebitPaise !== totalCreditPaise) {
      this.logger.error(
        `[Ledger Balancing Failure] Event ${eventId}: Total Debits (${totalDebitPaise} paise) !== Total Credits (${totalCreditPaise} paise)`,
      );
      throw new BadRequestException(
        `Ledger batch unbalanced for event ${eventId}: Debits (${totalDebitPaise}) !== Credits (${totalCreditPaise})`,
      );
    }

    const created = await (this.ledgerModel as any).create(documentsToCreate, { session, ordered: true });
    this.logger.log(
      `[Ledger Batch Recorded] Event ${eventId}: ${entries.length} legs, Balanced ${totalDebitPaise} paise (₹${totalDebitPaise / 100})`,
    );
    return created;
  }

  /** Backward-compatible single transaction recorder */
  async recordTransaction(
    data: {
      userId: string;
      orderId?: string;
      contractId?: any;
      type: LedgerTransactionType;
      amount: number;
      description: string;
      metadata?: Record<string, any>;
      financialEventId?: string;
      accountId?: LedgerAccountType;
      direction?: LedgerDirection;
      idempotencyKey?: string;
    },
    session?: any,
  ) {
    if (!Types.ObjectId.isValid(data.userId)) {
      throw new BadRequestException(`Invalid user ID for ledger entry: ${data.userId}`);
    }

    const amountPaise = Math.round(Math.abs(data.amount) * 100);
    const direction = data.direction || (data.amount >= 0 ? LedgerDirection.CREDIT : LedgerDirection.DEBIT);
    const clearsAt = data.metadata?.clearsAt;
    const isCleared = data.metadata?.isCleared !== undefined ? data.metadata.isCleared : true;

    const result = await (this.ledgerModel as any).create(
      [
        {
          financialEventId: data.financialEventId,
          accountId: data.accountId,
          direction,
          amountPaise,
          idempotencyKey: data.idempotencyKey,
          userId: new Types.ObjectId(data.userId),
          orderId: data.orderId ? new Types.ObjectId(data.orderId) : undefined,
          contractId: data.contractId ? new Types.ObjectId(data.contractId.toString()) : undefined,
          type: data.type,
          amount: data.amount,
          currency: 'INR',
          description: data.description,
          clearsAt,
          isCleared,
          metadata: data.metadata,
        },
      ],
      { session, ordered: true },
    );

    return result[0];
  }

  /**
   * Authoritative Wallet Balance Calculation.
   * Available = Sum of cleared SELLER_PAYABLE / WALLET_CREDIT / PAYOUT_REVERSAL minus WALLET_DEBIT.
   * Pending = Sum of uncleared SELLER_PAYABLE.
   */
  async getWalletBalance(
    userId: string,
    filters: {
      status?: string;
      search?: string;
      days?: number;
      page?: number;
      limit?: number;
    } = {},
  ) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }
    const objId = new Types.ObjectId(userId);

    // Aggregate user-specific earnings and withdrawals strictly without double-fee deductions
    const stats = await this.ledgerModel.aggregate([
      { $match: { userId: objId } },
      {
        $group: {
          _id: null,
          totalAvailable: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$isCleared', true] },
                    {
                      $in: [
                        '$type',
                        [
                          LedgerTransactionType.SELLER_PAYOUT,
                          LedgerTransactionType.WALLET_CREDIT,
                          LedgerTransactionType.WALLET_DEBIT,
                          LedgerTransactionType.PAYOUT_REVERSAL,
                        ],
                      ],
                    },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          totalPending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$isCleared', false] },
                    { $eq: ['$type', LedgerTransactionType.SELLER_PAYOUT] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          available: { $max: [0, '$totalAvailable'] },
          pending: { $max: [0, '$totalPending'] },
        },
      },
    ]);

    const txHistoryDays =
      filters.days ??
      this.configService.get<number>('LEDGER_TX_HISTORY_DAYS') ??
      90;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - txHistoryDays);

    const query: any = { userId: objId, createdAt: { $gte: cutoff } };

    if (filters.status) {
      if (filters.status === 'pending') query.isCleared = false;
      if (filters.status === 'completed') query.isCleared = true;
    }

    if (filters.search) {
      query.$or = [
        { description: { $regex: filters.search, $options: 'i' } },
        { type: { $regex: filters.search, $options: 'i' } },
      ];
    }

    const page = filters.page ? Number(filters.page) : 1;
    const limit = filters.limit ? Number(filters.limit) : 10;
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      this.ledgerModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.ledgerModel.countDocuments(query),
    ]);

    return {
      availableBalance: stats.length > 0 ? stats[0].available : 0,
      pendingBalance: stats.length > 0 ? stats[0].pending : 0,
      transactions,
      total,
      totalPages: Math.ceil(total / limit),
      page,
    };
  }

  /** Background task for scheduler to clear funds across all sellers without double-earning */
  async clearPendingFunds() {
    const result = await this.ledgerModel.updateMany(
      { isCleared: false, clearsAt: { $lt: new Date() } },
      { $set: { isCleared: true } },
    );
    this.logger.log(
      `[Scheduler] Cleared pending funds for ${result.modifiedCount} transactions (state transition only).`,
    );
    return result;
  }

  /**
   * Clears pending order funds for a seller if the clearance hold period has expired.
   */
  async clearOrderFunds(
    orderId: string,
    userId: string,
    session?: mongoose.ClientSession,
  ) {
    if (!Types.ObjectId.isValid(orderId) || !Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid order ID or user ID');
    }

    const query = {
      orderId: new Types.ObjectId(orderId),
      userId: new Types.ObjectId(userId),
      isCleared: false,
    };

    let queryExec = this.ledgerModel.find(query);
    if (session && typeof (queryExec as any).session === 'function') {
      queryExec = (queryExec as any).session(session);
    }
    const pendingTxs = await queryExec.lean();

    if (!pendingTxs || pendingTxs.length === 0) {
      return { success: true, modifiedCount: 0 };
    }

    const now = new Date();
    const hasUnmetHold = pendingTxs.some(
      (tx: any) => tx.clearsAt && new Date(tx.clearsAt) > now,
    );

    if (hasUnmetHold) {
      throw new BadRequestException(
        'Hold period has not elapsed yet for this order. Funds cannot be cleared early.',
      );
    }

    const updateResult = await this.ledgerModel.updateMany(
      query,
      { $set: { isCleared: true } },
      session ? { session } : undefined,
    );

    return {
      success: true,
      modifiedCount: updateResult.modifiedCount || 0,
    };
  }


  /**
   * Payout Request with Atomic Reservation & RazorpayX Two-Phase State Machine.
   */
  async requestPayout(
    userId: string,
    amount: number,
    accountDetails: {
      upi?: string;
      accountNumber?: string;
      ifsc?: string;
      bankName?: string;
      holderName?: string;
    },
  ) {
    const amountPaise = Math.round(amount * 100);
    if (amountPaise < 100000) {
      throw new BadRequestException('Minimum withdrawal amount is ₹1,000 (100,000 paise)');
    }

    // 1. Acquire Distributed Lock (Redis) for concurrent user requests
    const lockKey = `lock:payout:${userId}`;
    const isRedisReady = this.redisService.isReady();
    const acquired = isRedisReady
      ? await this.redisService.set(lockKey, 'locked', 30, 'NX')
      : true;
    if (!acquired) {
      throw new BadRequestException(
        'A payout request is already being processed for this user. Please wait.',
      );
    }

    const withdrawalId = `WD-${new Types.ObjectId().toString()}`;
    const financialEventId = `evt_wd_${withdrawalId}`;
    const idempotencyKey = `idemp_${withdrawalId}`;

    try {
      // 2. Start Atomic Database Transaction for Reservation
      const session = await this.connection.startSession();
      session.startTransaction();

      try {
        const wallet = await this.getWalletBalance(userId);
        if (wallet.availableBalance < amount) {
          throw new BadRequestException('Insufficient available balance for withdrawal');
        }

        // Atomically record reservation in the ledger inside the transaction
        await this.recordTransaction(
          {
            userId,
            financialEventId,
            accountId: LedgerAccountType.GATEWAY_CLEARING,
            direction: LedgerDirection.DEBIT,
            idempotencyKey,
            type: LedgerTransactionType.WALLET_DEBIT,
            amount: -amount,
            description: `Withdrawal reservation of ₹${amount}`,
            metadata: {
              withdrawalId,
              status: 'RESERVED',
              payoutMethod: accountDetails.upi ? 'UPI' : 'BANK',
            },
          },
          session,
        );

        await session.commitTransaction();
      } catch (dbErr) {
        await session.abortTransaction();
        throw dbErr;
      } finally {
        session.endSession();
      }

      // 3. Prepare RazorpayX Integration
      const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
      const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');
      const razorpayAccountNumber = this.configService.get<string>('RAZORPAY_ACCOUNT_NUMBER');

      // Development / Mock Payout Mode
      if (!keyId || !keySecret || !razorpayAccountNumber || this.configService.get('NODE_ENV') !== 'production') {
        const mockPayoutId = `pout_mock_${withdrawalId}`;
        await this.ledgerModel.updateOne(
          { financialEventId },
          {
            $set: {
              'metadata.status': 'PROCESSED',
              'metadata.razorpayPayoutId': mockPayoutId,
            },
          },
        );

        return {
          success: true,
          message: 'Withdrawal initiated successfully (Dev/Mock Mode).',
          razorpayPayoutId: mockPayoutId,
          withdrawalId,
        };
      }

      // 4. Execute Real RazorpayX Payout with dedicated X-Payout-Idempotency Header
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const headers = {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
        'X-Payout-Idempotency': idempotencyKey, // Dedicated idempotency header
      };

      const existingIds = await this.sellerProfilesService.getRazorpayIds(userId);
      let fundAccountId = existingIds.razorpayFundAccountId;

      if (!fundAccountId) {
        const contactRes = await axios.post(
          `${this.rzpBaseUrl}/contacts`,
          {
            name: accountDetails.holderName || 'Seller',
            type: 'vendor',
            reference_id: userId,
          },
          { headers },
        );
        const contactId = contactRes.data.id;

        const faPayload = accountDetails.upi
          ? { contact_id: contactId, account_type: 'vpa', vpa: { address: accountDetails.upi } }
          : {
              contact_id: contactId,
              account_type: 'bank_account',
              bank_account: {
                name: accountDetails.holderName || 'Seller',
                ifsc: accountDetails.ifsc,
                account_number: accountDetails.accountNumber,
              },
            };

        const faRes = await axios.post(`${this.rzpBaseUrl}/fund_accounts`, faPayload, { headers });
        fundAccountId = faRes.data.id;
        await this.sellerProfilesService.saveRazorpayIds(userId, contactId, fundAccountId);
      }

      const mode = accountDetails.upi ? 'UPI' : 'NEFT';
      const payoutRes = await axios.post(
        `${this.rzpBaseUrl}/payouts`,
        {
          account_number: razorpayAccountNumber,
          fund_account_id: fundAccountId,
          amount: amountPaise, // integer paise
          currency: 'INR',
          mode,
          purpose: 'payout',
          queue_if_low_balance: true,
          reference_id: withdrawalId, // Internal tracking ID
          narration: 'FreelanceHub earnings withdrawal',
        },
        { headers },
      );

      const rzpPayoutId = payoutRes.data.id;
      const status = payoutRes.data.status || 'processing';

      await this.ledgerModel.updateOne(
        { financialEventId },
        {
          $set: {
            'metadata.status': status.toUpperCase(),
            'metadata.razorpayPayoutId': rzpPayoutId,
          },
        },
      );

      return {
        success: true,
        message: 'Withdrawal initiated successfully. Funds will arrive via IMPS/UPI.',
        razorpayPayoutId: rzpPayoutId,
        withdrawalId,
      };
    } catch (err: any) {
      if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.error?.description || err.message;
        this.logger.error(`Razorpay payout failed: ${msg}`, err.stack);
        // Release reservation on terminal provider error
        await this.ledgerModel.deleteOne({ financialEventId });
        throw new InternalServerErrorException(`Payout failed: ${msg}`);
      }
      throw err;
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  /**
   * Handle RazorpayX Payout Webhooks & Reversals.
   */
  async handlePayoutWebhook(payload: any) {
    const event = payload?.event;
    const payout = payload?.payload?.payout?.entity;
    if (!payout) return;

    const rzpPayoutId = payout.id;
    const referenceId = payout.reference_id;
    this.logger.log(`[Payout Webhook] Received ${event} for payout ${rzpPayoutId} (ref: ${referenceId})`);

    if (event === 'payout.processed') {
      await this.ledgerModel.updateOne(
        { 'metadata.razorpayPayoutId': rzpPayoutId },
        { $set: { 'metadata.status': 'PROCESSED' } },
      );
    } else if (event === 'payout.failed' || event === 'payout.rejected') {
      // Release reservation on failure
      const existing = await this.ledgerModel.findOne({ 'metadata.razorpayPayoutId': rzpPayoutId });
      if (existing) {
        await this.ledgerModel.deleteOne({ _id: existing._id });
        this.logger.warn(`[Payout Webhook] Payout ${rzpPayoutId} failed. Released wallet reservation for user ${existing.userId}`);
      }
    } else if (event === 'payout.reversed') {
      // Record compensating credit to restore seller available balance
      const existing = await this.ledgerModel.findOne({ 'metadata.razorpayPayoutId': rzpPayoutId });
      if (existing) {
        const reversalEventId = `evt_rev_${rzpPayoutId}`;
        const alreadyReversed = await this.ledgerModel.findOne({ financialEventId: reversalEventId });
        if (!alreadyReversed) {
          await this.recordTransaction({
            userId: existing.userId.toString(),
            financialEventId: reversalEventId,
            accountId: LedgerAccountType.SELLER_PAYABLE,
            direction: LedgerDirection.CREDIT,
            type: LedgerTransactionType.PAYOUT_REVERSAL,
            amount: Math.abs(existing.amount),
            description: `Compensating credit for reversed payout ${rzpPayoutId}`,
            metadata: {
              originalPayoutId: rzpPayoutId,
              reversedAt: new Date(),
            },
          });
          this.logger.warn(`[Payout Webhook] Recorded compensating credit for reversed payout ${rzpPayoutId}`);
        }
      }
    }
  }
}
