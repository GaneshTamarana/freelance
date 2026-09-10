import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InjectConnection } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { Connection } from 'mongoose';
import {
  FreelanceDispute,
  FreelanceDisputeDocument,
  DisputeStatus,
} from '../../database/schemas/freelance-dispute.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
  FreelanceOrderStatus,
} from '../../database/schemas/freelance-order.schema.js';
import {
  LedgerTransaction,
  LedgerTransactionDocument,
  LedgerTransactionType,
  LedgerAccountType,
  LedgerDirection,
} from '../../database/schemas/ledger-transaction.schema.js';
import { RaiseDisputeDto, AddDisputeMessageDto } from './dto/dispute.dto.js';
import { FreelanceOrdersService } from '../freelance-orders/freelance-orders.service.js';
import { FreelanceLedgerService } from '../freelance-ledger/freelance-ledger.service.js';
import { FreelanceGateway } from '../socket/freelance.gateway.js';
import {
  PLATFORM_FEE_MULTIPLIER,
  DISPUTE_CLEARANCE_DAYS,
} from '../freelance-orders/constants/freelance.constants.js';
import { RefundReason } from '../../database/schemas/failed-refund.schema.js';

@Injectable()
export class FreelanceDisputesService {
  private readonly logger = new Logger(FreelanceDisputesService.name);

  constructor(
    @InjectModel(FreelanceDispute.name)
    private disputeModel: Model<FreelanceDisputeDocument>,
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
    private ledgerService: FreelanceLedgerService,
    private ordersService: FreelanceOrdersService,
    private freelanceGateway: FreelanceGateway,
    @InjectConnection() private readonly connection: Connection,
  ) { }

  /** Raise a dispute for an order */
  async raise(userId: string, dto: RaiseDisputeDto) {
    const order = await this.orderModel.findById(dto.orderId);
    if (!order) throw new NotFoundException('Order not found');

    const clientId = order.clientId.toString();
    const freelancerId = order.freelancerId.toString();

    if (userId !== clientId && userId !== freelancerId) {
      throw new ForbiddenException('You are not part of this order');
    }

    // Check if already disputed
    const existing = await this.disputeModel.findOne({
      orderId: new Types.ObjectId(dto.orderId),
    } as any);
    if (existing)
      throw new ConflictException('A dispute already exists for this order');

    const raisedByRole = userId === clientId ? 'client' : 'freelancer';

    const dispute = (await this.disputeModel.create({
      orderId: new Types.ObjectId(dto.orderId),
      contractId: order.contractId ?? undefined,
      raisedBy: new Types.ObjectId(userId),
      raisedByRole,
      reason: dto.reason,
      description: dto.description,
      status: DisputeStatus.OPEN,
      thread: [
        {
          senderId: new Types.ObjectId(userId),
          role: raisedByRole,
          text: dto.description,
          timestamp: new Date(),
        },
      ],
    } as any)) as any;

    // Mark order as disputed
    await this.orderModel.updateOne(
      { _id: dto.orderId },
      { status: FreelanceOrderStatus.DISPUTED },
    );

    // Notify both order participants in real-time
    this.freelanceGateway.emitOrderUpdate(order.orderId, 'dispute.raised', {
      orderId: order.orderId,
      disputeId: dispute._id.toString(),
      reason: dispute.reason,
      raisedByRole,
      status: FreelanceOrderStatus.DISPUTED,
    });

    return dispute;
  }

  /** Get dispute for an order */
  async getForOrder(orderId: string, userId: string, isAdmin = false) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');

    const clientId = order.clientId.toString();
    const freelancerId = order.freelancerId.toString();
    if (!isAdmin && userId !== clientId && userId !== freelancerId) {
      throw new ForbiddenException('Access denied');
    }

    return this.disputeModel
      .findOne({ orderId: new Types.ObjectId(orderId) } as any)
      .populate('raisedBy', 'firstName lastName avatar')
      .populate(
        'orderId',
        'orderId projectTitle totalAmount status deliveryFiles deliveryUrl deliveryNote deliveredAt',
      )
      .lean();
  }

  /** Add a message to the dispute thread */
  async addMessage(
    disputeId: string,
    userId: string,
    dto: AddDisputeMessageDto,
  ) {
    const dispute = await this.disputeModel
      .findById(disputeId)
      .populate('orderId');
    if (!dispute) throw new NotFoundException('Dispute not found');

    const order = dispute.orderId as any;
    const clientId = order.clientId.toString();
    const freelancerId = order.freelancerId.toString();
    if (userId !== clientId && userId !== freelancerId) {
      throw new ForbiddenException('Access denied');
    }

    const role = userId === clientId ? 'client' : 'freelancer';

    await this.disputeModel.updateOne({ _id: disputeId }, {
      $set: { status: DisputeStatus.UNDER_REVIEW },
      $push: {
        thread: {
          senderId: new Types.ObjectId(userId),
          role,
          text: dto.text,
          timestamp: new Date(),
        },
      },
    } as any);

    if (this.freelanceGateway && this.freelanceGateway.server) {
      this.freelanceGateway.server.emit('monitor:refresh');
    }

    return this.disputeModel.findById(disputeId).lean();
  }

  /** Get all disputes (admin summary) */
  async getAll(page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;
    const [data, total] = await Promise.all([
      this.disputeModel
        .find()
        .populate('raisedBy', 'firstName lastName')
        .populate(
          'orderId',
          'orderId projectTitle totalAmount status deliveryFiles deliveryUrl deliveryNote deliveredAt',
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      this.disputeModel.countDocuments(),
    ]);
    return {
      data,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  /** Get disputes for a specific user (as side participant) */
  async findForUser(userId: string, page = 1, limit = 20) {
    if (!Types.ObjectId.isValid(userId)) {
      return {
        data: [],
        total: 0,
        page,
        limit: Math.min(limit, 50),
        totalPages: 0,
      };
    }

    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;
    const userObjId = new Types.ObjectId(userId);

    // Use a single aggregation join so we never load 1000+ order IDs into memory
    const pipeline: any[] = [
      {
        $lookup: {
          from: 'freelanceorders',
          localField: 'orderId',
          foreignField: '_id',
          as: 'order',
        },
      },
      { $unwind: '$order' },
      {
        $match: {
          $or: [
            { 'order.clientId': userObjId },
            { 'order.freelancerId': userObjId },
          ],
        },
      },
    ];

    const [countResult, data] = await Promise.all([
      this.disputeModel.aggregate([...pipeline, { $count: 'total' }]),
      this.disputeModel.aggregate([
        ...pipeline,
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: safeLimit },
        {
          $lookup: {
            from: 'users',
            localField: 'raisedBy',
            foreignField: '_id',
            as: 'raisedByUser',
          },
        },
        {
          $unwind: { path: '$raisedByUser', preserveNullAndEmptyArrays: true },
        },
        {
          $project: {
            status: 1,
            reason: 1,
            description: 1,
            resolution: 1,
            createdAt: 1,
            updatedAt: 1,
            raisedByRole: 1,
            raisedBy: {
              _id: '$raisedByUser._id',
              firstName: '$raisedByUser.firstName',
              lastName: '$raisedByUser.lastName',
            },
            orderId: {
              _id: '$order._id',
              orderId: '$order.orderId',
              projectTitle: '$order.projectTitle',
              totalAmount: '$order.totalAmount',
              status: '$order.status',
            },
          },
        },
      ]),
    ]);

    const total = countResult[0]?.total ?? 0;
    return {
      data,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  /** Admin: Resolve a dispute — all financial actions wrapped in a single session */
  async resolve(
    disputeId: string,
    resolution: DisputeStatus,
    comment: string,
    isAdmin = false,
    refundPercent?: number,
  ) {
    if (!isAdmin) {
      throw new ForbiddenException('Only administrators can resolve disputes');
    }

    if (resolution === DisputeStatus.RESOLVED_PARTIAL) {
      if (
        refundPercent === undefined ||
        refundPercent < 0 ||
        refundPercent > 100
      ) {
        throw new BadRequestException(
          'refundPercent (0–100) is required for partial resolution',
        );
      }
    }

    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      // Atomic guard: only resolve if still open/under_review
      const dispute = await this.disputeModel.findOneAndUpdate(
        {
          _id: disputeId,
          status: { $in: [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW] },
        },
        {
          $set: {
            status: resolution,
            resolvedAt: new Date(),
            ...(refundPercent !== undefined ? { refundPercent } : {}),
          },
          $push: {
            thread: {
              senderId: null,
              role: 'admin',
              text: `RESOLUTION: ${resolution.replace(/_/g, ' ').toUpperCase()}${refundPercent !== undefined ? ` (${refundPercent}% refund)` : ''}\n\n${comment}`,
              timestamp: new Date(),
            },
          },
        } as any,
        { new: true, session },
      );

      if (!dispute) {
        await session.abortTransaction();
        const existing = await this.disputeModel.findById(disputeId).lean();
        if (!existing) throw new NotFoundException('Dispute not found');
        throw new BadRequestException(
          `Dispute has already been resolved (status: ${existing.status})`,
        );
      }

      const order = await this.orderModel
        .findById(dispute.orderId)
        .session(session);
      if (!order) throw new NotFoundException('Order not found');

      if (resolution === DisputeStatus.RESOLVED_REFUND) {
        // Full refund — delegate to cancelAndRefund (has its own session internally)
        // We commit current session first so dispute status is persisted, then call refund.
        await session.commitTransaction();
        await this.ordersService.cancelAndRefund(order.orderId, 'admin', true);

        if (this.freelanceGateway && this.freelanceGateway.server) {
          this.freelanceGateway.server.emit('monitor:refresh');
        }

        return dispute;
      } else if (resolution === DisputeStatus.RESOLVED_PARTIAL) {
        // Partial refund: split escrow between client and seller
        const clientRefundAmount = Math.round(
          order.totalAmount * (refundPercent! / 100),
        );
        const sellerReleaseAmount = order.totalAmount - clientRefundAmount;
        const sellerBase = Math.round(
          sellerReleaseAmount / PLATFORM_FEE_MULTIPLIER,
        );
        const platformFee = sellerReleaseAmount - sellerBase;

        const clientId = order.clientId.toString();
        const freelancerId = order.freelancerId.toString();
        const orderMongoId = (order as any)._id.toString();

        const totalEscrowPaise = Math.round(order.totalAmount * 100);
        const clientRefundPaise = Math.round(clientRefundAmount * 100);
        const sellerNetPaise = Math.round(sellerBase * 100);
        const feePaise = totalEscrowPaise - clientRefundPaise - sellerNetPaise;
        const financialEventId = `evt_disp_${disputeId}_${Date.now()}`;

        const batchEntries: any[] = [
          {
            financialEventId,
            accountId: LedgerAccountType.ESCROW_ACCOUNT,
            direction: LedgerDirection.DEBIT,
            amountPaise: totalEscrowPaise,
            userId: clientId,
            orderId: orderMongoId,
            contractId: order.contractId,
            type: LedgerTransactionType.ESCROW_DEBIT,
            description: `Escrow released for dispute resolution (${refundPercent}% client / ${100 - (refundPercent || 0)}% seller)`,
          },
        ];

        if (clientRefundPaise > 0) {
          batchEntries.push({
            financialEventId,
            accountId: LedgerAccountType.CLIENT_CLEARING,
            direction: LedgerDirection.CREDIT,
            amountPaise: clientRefundPaise,
            userId: clientId,
            orderId: orderMongoId,
            contractId: order.contractId,
            type: LedgerTransactionType.REFUND,
            description: `Partial refund (${refundPercent}%) for disputed order ${order.orderId}`,
          });
        }

        if (sellerNetPaise > 0) {
          const clearsAt = new Date();
          clearsAt.setDate(clearsAt.getDate() + DISPUTE_CLEARANCE_DAYS);

          batchEntries.push({
            financialEventId,
            accountId: LedgerAccountType.SELLER_PAYABLE,
            direction: LedgerDirection.CREDIT,
            amountPaise: sellerNetPaise,
            userId: freelancerId,
            orderId: orderMongoId,
            contractId: order.contractId,
            type: LedgerTransactionType.SELLER_PAYOUT,
            description: `Dispute settlement payout for order ${order.orderId}`,
            clearsAt,
            isCleared: false,
          });
        }

        if (feePaise > 0) {
          batchEntries.push({
            financialEventId,
            accountId: LedgerAccountType.PLATFORM_REVENUE,
            direction: LedgerDirection.CREDIT,
            amountPaise: feePaise,
            userId: freelancerId,
            orderId: orderMongoId,
            contractId: order.contractId,
            type: LedgerTransactionType.FEE_DEDUCTION,
            description: `Platform fee on dispute settlement for order ${order.orderId}`,
            isCleared: true,
          });
        }

        await this.ledgerService.recordTransactionBatch(batchEntries, session);

        await this.orderModel.updateOne(
          { _id: order._id },
          {
            $set: {
              status: FreelanceOrderStatus.CANCELLED,
              completedAt: new Date(),
            },
          },
          { session },
        );

        await session.commitTransaction();

        // Trigger Razorpay partial refund (best-effort, after DB commit).
        // triggerGatewayRefund persists a FailedRefund record on error for scheduler retry.
        if (order.razorpayPaymentId && clientRefundAmount > 0) {
          this.ordersService
            .triggerGatewayRefund(
              order.razorpayPaymentId,
              clientRefundAmount,
              order.orderId,
              RefundReason.DISPUTE_PARTIAL,
            )
            .catch((err: any) =>
              this.logger.error(
                `Partial gateway refund failed: ${err.message}`,
              ),
            );
        }

        if (this.freelanceGateway && this.freelanceGateway.server) {
          this.freelanceGateway.server.emit('monitor:refresh');
        }

        return dispute;
      } else if (
        resolution === DisputeStatus.RESOLVED_RELEASE ||
        resolution === DisputeStatus.CLOSED
      ) {
        const allAlreadyReleased =
          order.milestones?.length > 0 &&
          (order.milestones as any[]).every(
            (m) => m.status === 'completed' || m.status === 'released',
          );

        if (allAlreadyReleased) {
          await this.orderModel.updateOne(
            { _id: order._id },
            { $set: { status: 'completed', completedAt: new Date() } },
            { session },
          );
          await session.commitTransaction();
        } else {
          await session.commitTransaction();
          await this.ordersService.completeOrder(
            order.orderId,
            order.clientId.toString(),
            true,
          );
        }
        return dispute;
      }

      await session.commitTransaction();

      if (this.freelanceGateway && this.freelanceGateway.server) {
        this.freelanceGateway.server.emit('monitor:refresh');
      }

      return dispute;
    } catch (err) {
      if (session.inTransaction()) await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }
}
