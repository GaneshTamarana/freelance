import { randomBytes } from 'crypto';
import sanitizeHtml from 'sanitize-html';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FreelanceContractsService } from '../freelance-contracts/freelance-contracts.service.js';
import { ContractStatus, ContractSource, ContractType } from '../../database/schemas/contract.schema.js';
import {
  PLATFORM_FEE_MULTIPLIER,
  MILESTONE_CLEARANCE_DAYS,
  ORDER_CLEARANCE_DAYS,
  REQUEST_EXPIRY_HOURS,
  PAYMENT_WINDOW_HOURS,
  AUTO_ACCEPT_REVIEW_DAYS,
  MAX_REFUND_RETRY_ATTEMPTS,
} from './constants/freelance.constants.js';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { Connection, ClientSession } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectConnection } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import Razorpay from 'razorpay';
import { Inject, forwardRef } from '@nestjs/common';
import { ConversationsService } from '../conversations/conversations.service.js';
import { MessagesService } from '../messages/messages.service.js';
import {
  ConversationType,
  FreelanceConversationStatus,
} from '../conversations/schemas/conversation.schema.js';
import { MessagingGateway } from '../socket/messaging.gateway.js';
import { WorkroomService } from '../freelance-workroom/services/workroom.service.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
  FreelanceOrderStatus,
} from '../../database/schemas/freelance-order.schema.js';
import { NotificationType } from '../../database/schemas/notification.schema.js';
import {
  Gig,
  GigDocument,
  GigPackage,
} from '../../database/schemas/gig.schema.js';
import {
  FreelancerProfile,
  FreelancerProfileDocument,
} from '../../database/schemas/freelancer-profile.schema.js';
import { FreelanceLedgerService } from '../freelance-ledger/freelance-ledger.service.js';
import {
  LedgerTransaction,
  LedgerTransactionDocument,
  LedgerTransactionType,
  LedgerAccountType,
  LedgerDirection,
} from '../../database/schemas/ledger-transaction.schema.js';
import {
  CreateFromProposalDto,
  CreateFromGigDto,
  SendMessageDto,
  SubmitDeliveryDto,
  UpdateMilestoneDto,
  RequestRevisionDto,
  SubmitRequirementsDto,
} from './dto/freelance-order.dto.js';
import { FreelanceGateway } from '../socket/freelance.gateway.js';
import { NotificationService } from '../notification/notification.service.js';
import { RequestOrderDto } from './dto/freelance-order.dto.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { ActivityService } from '../activity/activity.service.js';
import {
  FailedRefund,
  FailedRefundDocument,
  RefundReason,
} from '../../database/schemas/failed-refund.schema.js';
import {
  FreelanceWorkroomMessage,
  FreelanceWorkroomMessageDocument,
} from '../../database/schemas/freelance-workroom-message.schema.js';
import {
  FreelanceActivityLog,
  FreelanceActivityLogDocument,
} from '../../database/schemas/freelance-activity-log.schema.js';

@Injectable()
export class FreelanceOrdersService {
  private readonly logger = new Logger(FreelanceOrdersService.name);

  private readonly razorpay: any;

  constructor(
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
    @InjectModel(FreelancerProfile.name)
    private sellerModel: Model<FreelancerProfileDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(LedgerTransaction.name)
    private ledgerModel: Model<LedgerTransactionDocument>,
    @InjectModel(FailedRefund.name)
    private failedRefundModel: Model<FailedRefundDocument>,
    @InjectModel(FreelanceWorkroomMessage.name)
    private workroomMessageModel: Model<FreelanceWorkroomMessageDocument>,
    @InjectModel(FreelanceActivityLog.name)
    private activityLogModel: Model<FreelanceActivityLogDocument>,
    private freelanceGateway: FreelanceGateway,
    private notificationService: NotificationService,
    private ledgerService: FreelanceLedgerService,
    private eventEmitter: EventEmitter2,
    private contractsService: FreelanceContractsService,
    @InjectConnection() private readonly connection: Connection,
    @Inject(forwardRef(() => ConversationsService))
    private readonly conversationsService: ConversationsService,
    @Inject(forwardRef(() => MessagesService))
    private readonly messagesService: MessagesService,
    @Inject(forwardRef(() => MessagingGateway))
    private readonly messagingGateway: MessagingGateway,
    private readonly configService: ConfigService,
    private readonly activityService: ActivityService,
    private readonly workroomService: WorkroomService,
  ) {
    this.razorpay = new Razorpay({
      key_id: this.configService.get<string>('RAZORPAY_KEY_ID')!,
      key_secret: this.configService.get<string>('RAZORPAY_KEY_SECRET')!,
    });
  }

  /** ───────────────────────────────── ORDER CREATION ───────────────────────────────── */

  /** Create order from accepted proposal */
  async createFromProposal(
    dto: CreateFromProposalDto,
    session?: any,
  ): Promise<FreelanceOrder> {
    const orderId = await this.generateUniqueOrderId();
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + dto.deadlineDays);

    if (dto.milestones.length > 0) {
      const milestoneTotal = dto.milestones.reduce(
        (sum, m) => sum + m.amount,
        0,
      );
      if (milestoneTotal !== dto.totalAmount) {
        throw new BadRequestException(
          `Milestone amounts (${milestoneTotal}) must sum to the total order amount (${dto.totalAmount})`,
        );
      }
    }

    let cumDays = 0;
    const milestones = dto.milestones.map((m) => {
      cumDays += m.durationDays;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + cumDays);
      return {
        title: m.title,
        amount: m.amount,
        dueDate,
        status: 'pending' as const,
      };
    });

    // If no milestones provided, create a single milestone for the total
    const finalMilestones =
      milestones.length > 0
        ? milestones
        : [
            {
              title: 'Project Completion',
              amount: dto.totalAmount,
              dueDate: deadline,
              status: 'pending' as const,
            },
          ];

    const [order] = await (this.orderModel as any).create(
      [
        {
          orderId,
          clientId: new Types.ObjectId(dto.clientId),
          freelancerId: new Types.ObjectId(dto.freelancerId),
          projectId: new Types.ObjectId(dto.projectId),
          proposalId: new Types.ObjectId(dto.proposalId),
          contractId: dto.contractId ? new Types.ObjectId(dto.contractId) : undefined,
          projectTitle: dto.projectTitle,
          totalAmount: Math.round(dto.totalAmount * PLATFORM_FEE_MULTIPLIER),
          deadline,
          status: FreelanceOrderStatus.IN_PROGRESS,
          requirementsSubmitted: true,
          requirementsText: `Accepted proposal for project: ${dto.projectTitle}`,
          milestones: finalMilestones.map((m) => ({
            ...m,
            amount: Math.round(m.amount * PLATFORM_FEE_MULTIPLIER),
            status: 'in-progress' as const,
          })),
          razorpayOrderId: dto.razorpayOrderId,
          razorpayPaymentId: dto.razorpayPaymentId,
          isPaid: !!dto.razorpayPaymentId,
        },
      ],
      { session },
    );

    await this.addActivityLog(
      order._id.toString(),
      'system',
      `Order ${orderId} created. Project started!`,
    );

    // Initialize freelance workroom mapping and CONTRACT_CREATED log
    try {
      await this.workroomService.initializeWorkroom(
        order._id.toString(),
        dto.proposalId,
        dto.clientId,
        dto.freelancerId,
      );
    } catch (err: any) {
      this.logger.error(`Failed to initialize workroom: ${err.message}`);
    }

    // Ensure project is removed from marketplace by setting status to awarded
    if (dto.projectId) {
      try {
        await this.orderModel.db.collection('freelanceprojects').updateOne(
          { _id: new Types.ObjectId(dto.projectId) },
          {
            $set: {
              status: 'awarded',
              awardedFreelancerId: new Types.ObjectId(dto.freelancerId),
            },
          },
          session ? { session } : {},
        );
      } catch (err: any) {
        this.logger.warn(`Could not update project status to awarded: ${err.message}`);
      }
    }

    // Ensure proposal status is updated to accepted
    if (dto.proposalId) {
      try {
        await this.orderModel.db.collection('proposals').updateOne(
          { _id: new Types.ObjectId(dto.proposalId) },
          {
            $set: {
              status: 'accepted',
            },
          },
          session ? { session } : {},
        );
      } catch (err: any) {
        this.logger.warn(`Could not update proposal status to accepted: ${err.message}`);
      }
    }

    // Financial: Record Escrow Credit
    await this.ledgerService.recordTransaction(
      {
        userId: dto.clientId,
        orderId: order._id.toString(),
        contractId: dto.contractId ? new Types.ObjectId(dto.contractId) : undefined,
        type: LedgerTransactionType.ESCROW_CREDIT,
        amount: Math.round(dto.totalAmount * PLATFORM_FEE_MULTIPLIER),
        description: `Escrow funded for project: ${dto.projectTitle}`,
      },
      session,
    );

    return order as FreelanceOrder;
  }

  /** NEW: Phase 1 — Client Requests the Gig */
  async requestOrder(
    clientId: string,
    dto: RequestOrderDto,
  ): Promise<FreelanceOrder> {
    const gig = await this.gigModel.findById(dto.gigId);
    if (!gig) throw new NotFoundException('Gig not found');

    if (gig.sellerId.toString() === clientId) {
      throw new BadRequestException('You cannot hire yourself');
    }

    // Prevent duplicate pending requests from the same client to the same seller
    const existingRequest = await this.orderModel
      .findOne({
        clientId: new Types.ObjectId(clientId),
        freelancerId: gig.sellerId,
        gigId: gig._id,
        status: FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
      } as any)
      .lean();
    if (existingRequest) {
      throw new BadRequestException(
        'You already have a pending order request for this gig. Please wait for the seller to respond.',
      );
    }

    const pkg = gig[`${dto.packageType}Package` as keyof Gig] as
      | GigPackage
      | undefined;

    if (!pkg)
      throw new BadRequestException(
        'Selected package is not available for this gig',
      );

    const client = await this.userModel
      .findById(clientId)
      .select('firstName lastName')
      .lean();

    const orderId = await this.generateUniqueOrderId();
    const requestExpiresAt = new Date();
    requestExpiresAt.setHours(
      requestExpiresAt.getHours() + REQUEST_EXPIRY_HOURS,
    );

    const order = await (this.orderModel as any).create({
      orderId,
      clientId: new Types.ObjectId(clientId),
      freelancerId: gig.sellerId,
      gigId: gig._id,
      projectTitle: this.sanitizeText(dto.projectTitle || gig.title),
      totalAmount: Math.round((pkg as any).price * PLATFORM_FEE_MULTIPLIER),
      deadline: new Date(dto.clientDeadline),
      status: FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
      requirementsText: this.sanitizeText(dto.requirements),
      requirementsSubmitted: true,
      packageType: dto.packageType,
      revisionsAllowed: this.parseRevisions(pkg?.revisions),
      activityLog: [
        {
          type: 'system',
          text: `Order request submitted for "${dto.packageType}" package. Awaiting seller acceptance.`,
          timestamp: new Date(),
        },
      ],
      milestones: [
        {
          title: 'Project Completion',
          amount: Math.round((pkg as any).price * PLATFORM_FEE_MULTIPLIER),
          dueDate: new Date(dto.clientDeadline),
          status: 'pending',
        },
      ],
    } as any);

    await this.addActivityLog(
      order._id.toString(),
      'system',
      `Order request submitted for "${dto.packageType}" package. Awaiting seller acceptance.`,
    );

    // Notify Seller
    await this.notificationService.create({
      recipientId: gig.sellerId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'New Order Request',
      message: `${client?.firstName} ${client?.lastName} wants to hire you for "${gig.title}"`,
      data: { orderId, status: 'requested', link: '/seller/orders?tab=requests' },
    });

    this.freelanceGateway.emitToUser(gig.sellerId.toString(), 'notification', {
      type: 'order.request.received',
      title: 'New Order Request',
      message: `${client?.firstName || 'A client'} wants to hire you.`,
    });

    this.freelanceGateway.emitOrderUpdate(orderId, 'order.request.received', {
      orderId,
      clientName: `${client?.firstName || 'Client'}`,
      gigTitle: gig.title,
      packageType: dto.packageType,
      requirements: dto.requirements,
    });

    // Activity notification for seller
    this.emitFreelanceActivity({
      recipientId: gig.sellerId.toString(),
      actorId: clientId,
      type: 'freelance_order_placed',
      entityId: order._id.toString(),
      content: `New order for "${gig.title}" — ${dto.packageType} package`,
      metadata: { orderId, gigTitle: gig.title },
    });

    return order;
  }

  /** PHASE 2: Direct Gig Purchase — Create order immediately after Razorpay payment */
  async createFromGig(
    clientId: string,
    dto: CreateFromGigDto,
  ): Promise<FreelanceOrder> {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      const gig = await this.gigModel.findById(dto.gigId).session(session);
      if (!gig) throw new NotFoundException('Gig not found');

      if (gig.sellerId.toString() === clientId) {
        throw new BadRequestException('You cannot hire yourself');
      }

      const packageKey = (dto.selectedPackage || 'basic') as string;
      const pkg = gig[`${packageKey}Package` as keyof Gig] as
        | GigPackage
        | undefined;

      if (!pkg)
        throw new BadRequestException(
          'Selected package is not available for this gig',
        );

      const price = (pkg as any).price as number;
      const deliveryDays: number = (pkg as any).deliveryDays ?? 7;
      const orderId = await this.generateUniqueOrderId();
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + deliveryDays);

      const hasRequirements = !!dto.requirements?.trim();

      // Create Contract in PENDING state (frozen snapshot)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const contract = await this.contractsService.create({
        clientId: new Types.ObjectId(clientId),
        freelancerId: gig.sellerId as any,
        gigId: gig._id as any,
        status: ContractStatus.PENDING,
        contractType: ContractType.FIXED,
        sourceType: ContractSource.GIG,
        contractTitle: dto.orderTitle || gig.title,
        agreedPrice: Math.round(price * PLATFORM_FEE_MULTIPLIER),
        currency: 'INR',
        agreedDeadline: deadline,
        acceptedAt: new Date(),
        expiresAt,
        snapshot: {
          title: gig.title,
          description: gig.description ?? '',
          requirements: dto.requirements ?? '',
          attachments: [],
        },
        metadata: {
          platformVersion: '1.0.0',
          createdBy: new Types.ObjectId(clientId),
        },
      }, session);

      // Transition Contract to ACTIVE since payment is verified
      await this.contractsService.activateContract(contract._id.toString(), session);

      const [order] = await (this.orderModel as any).create(
        [
          {
            orderId,
            clientId: new Types.ObjectId(clientId),
            freelancerId: gig.sellerId,
            gigId: gig._id,
            contractId: contract._id,
            projectTitle: this.sanitizeText(dto.orderTitle || gig.title),
            totalAmount: Math.round(price * PLATFORM_FEE_MULTIPLIER),
            deadline,
            status: hasRequirements
              ? FreelanceOrderStatus.IN_PROGRESS
              : FreelanceOrderStatus.PENDING_REQUIREMENTS,
            isPaid: true,
            requirementsText: this.sanitizeText(dto.requirements || ''),
            requirementsSubmitted: hasRequirements,
            razorpayOrderId: dto.razorpayOrderId,
            razorpayPaymentId: dto.razorpayPaymentId,
            packageType: packageKey,
            revisionsAllowed: this.parseRevisions(pkg?.revisions),
            milestones: [
              {
                title: 'Project Completion',
                amount: Math.round(price * PLATFORM_FEE_MULTIPLIER),
                dueDate: deadline,
                status: hasRequirements ? 'in-progress' : 'pending',
              },
            ],
          },
        ],
        { session },
      );

      await this.addActivityLog(
        order._id.toString(),
        'system',
        `Order ${orderId} created via gig purchase. ${hasRequirements ? 'Project started!' : 'Awaiting client requirements.'}`,
      );

      await this.ledgerService.recordTransaction(
        {
          userId: clientId,
          orderId: order._id.toString(),
          contractId: contract._id,
          type: LedgerTransactionType.ESCROW_CREDIT,
          amount: Math.round(price * PLATFORM_FEE_MULTIPLIER),
          description: `Escrow funded for gig: ${dto.orderTitle || gig.title}`,
        },
        session,
      );

      await session.commitTransaction();

      await this.notificationService.create({
        recipientId: gig.sellerId.toString(),
        type: NotificationType.ORDER_UPDATE,
        title: 'New Order Received!',
        message: `You have a new paid order for "${gig.title}".`,
        data: { orderId, status: 'in_progress', link: `/workroom/${orderId}` },
      });

      this.freelanceGateway.emitToUser(
        gig.sellerId.toString(),
        'notification',
        {
          type: 'order.new',
          title: 'New Order Received!',
          message: `You have a new paid order for "${gig.title}".`,
          orderId,
        },
      );

      return order as FreelanceOrder;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  /** NEW: Phase 3 — Seller Accepts the Order */
  async acceptOrder(orderId: string, freelancerId: string) {
    const order = await this.getOrderForFreelancer(orderId, freelancerId);
    this.validateTransition(
      order.status as FreelanceOrderStatus,
      FreelanceOrderStatus.AWAITING_PAYMENT,
    );

    const paymentExpiresAt = new Date();
    paymentExpiresAt.setHours(
      paymentExpiresAt.getHours() + PAYMENT_WINDOW_HOURS,
    );

    order.status = FreelanceOrderStatus.AWAITING_PAYMENT;
    order.paymentExpiresAt = paymentExpiresAt;
    order.acceptedAt = new Date();

    await this.addActivityLog(
      (order as any)._id.toString(),
      'system',
      'Seller accepted the order request. Awaiting payment from client.',
    );

    const result = await order.save();

    const seller = await this.userModel
      .findById(freelancerId)
      .select('firstName lastName')
      .lean();
    const sellerName = seller
      ? `${seller.firstName} ${seller.lastName}`.trim()
      : 'The seller';

    // Notify Client
    await this.notificationService.create({
      recipientId: order.clientId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'Order Request Accepted!',
      message: `${sellerName} has accepted your request. Please complete payment to start work.`,
      data: { orderId, status: 'awaiting_payment', link: `/client/checkout/${orderId}` },
    });

    this.freelanceGateway.emitOrderUpdate(orderId, 'order.accepted', {
      orderId,
      sellerName,
    });

    // Activity notification for client
    this.emitFreelanceActivity({
      recipientId: order.clientId.toString(),
      actorId: freelancerId,
      type: 'freelance_order_accepted',
      entityId: (result as any)._id.toString(),
      content: `${sellerName} accepted your order request for "${order.projectTitle}"`,
      metadata: { orderId },
    });

    return result;
  }

  /** NEW: Phase 3 — Seller Declines the Order */
  async declineOrder(orderId: string, freelancerId: string) {
    const order = await this.getOrderForFreelancer(orderId, freelancerId);
    this.validateTransition(
      order.status as FreelanceOrderStatus,
      FreelanceOrderStatus.DECLINED,
    );

    order.status = FreelanceOrderStatus.DECLINED;
    await this.addActivityLog(
      (order as any)._id.toString(),
      'system',
      'Seller declined the order request.',
    );

    const result = await order.save();

    // Notify Client
    await this.notificationService.create({
      recipientId: order.clientId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'Order Request Declined',
      message: `Unfortunately, the freelancer has declined your latest order request.`,
      data: { orderId, status: 'declined', link: '/client/orders' },
    });

    this.freelanceGateway.emitOrderUpdate(orderId, 'order_updated', result);

    this.emitFreelanceActivity({
      recipientId: order.clientId.toString(),
      actorId: freelancerId,
      type: 'freelance_order_declined',
      entityId: (result as any)._id.toString(),
      content: `Your order request for "${order.projectTitle}" was declined`,
      metadata: { orderId },
    });

    return result;
  }

  /** NEW: Phase 1 — Client Cancels Request */
  async cancelOrderRequest(orderId: string, clientId: string) {
    const order = await this.getOrderForClient(orderId, clientId);
    this.validateTransition(
      order.status as FreelanceOrderStatus,
      FreelanceOrderStatus.CANCELLED,
    );

    order.status = FreelanceOrderStatus.CANCELLED;
    await this.addActivityLog(
      (order as any)._id.toString(),
      'system',
      'Order request cancelled by client.',
    );

    const result = await order.save();

    // Notify Seller
    await this.notificationService.create({
      recipientId: order.freelancerId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'Order Request Cancelled',
      message: `The client has cancelled their project request.`,
      data: { orderId, status: 'cancelled', link: '/seller/orders' },
    });

    this.freelanceGateway.emitOrderUpdate(orderId, 'order.cancelled', {
      orderId,
      by: 'client',
    });

    return result;
  }

  /** NEW: Phase 5 — Activate Workroom after Payment */
  async activateOrder(
    orderId: string,
    clientId: string,
    razorpayOrderId?: string,
    razorpayPaymentId?: string,
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      // Atomically flip isPaid from false → true. If another request already flipped it,
      // findOneAndUpdate returns null and we short-circuit (prevents concurrent double ESCROW_CREDIT).
      const isObjectId =
        Types.ObjectId.isValid(orderId) && orderId.length === 24;
      const matchFilter = {
        ...(isObjectId ? { _id: new Types.ObjectId(orderId) } : { orderId }),
        clientId: new Types.ObjectId(clientId),
        isPaid: false,
      };
      const order = await this.orderModel.findOneAndUpdate(
        matchFilter as any,
        { $set: { isPaid: true, razorpayOrderId, razorpayPaymentId } },
        { session, new: false }, // new:false → returns pre-update doc so we can validate current status
      );

      if (!order) {
        // Either wrong client, not found, or already paid — all safe to treat as idempotent
        await session.abortTransaction();
        const existing = await this.getOrderForClient(orderId, clientId);
        if (existing?.isPaid) return existing;
        throw new NotFoundException('Order not found or access denied');
      }

      this.validateTransition(
        order.status as FreelanceOrderStatus,
        FreelanceOrderStatus.IN_PROGRESS,
      );

      // Capture pre-mutation status BEFORE we overwrite it below.
      // `order` is the pre-update document (new:false), so this is the status
      // that existed in the DB at the time of the atomic isPaid flip.
      const preUpdateStatus = order.status as FreelanceOrderStatus;

      order.status = FreelanceOrderStatus.IN_PROGRESS;
      order.startedAt = new Date();
      if (order.milestones?.length > 0) {
        order.milestones[0].status = 'in-progress';
      }

      // Create Contract in PENDING state (frozen snapshot)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const contract = await this.contractsService.create({
        clientId: new Types.ObjectId(clientId),
        freelancerId: order.freelancerId as any,
        gigId: (order.gigId as any) ?? undefined,
        status: ContractStatus.PENDING,
        contractType: ContractType.FIXED,
        sourceType: ContractSource.GIG,
        contractTitle: order.projectTitle,
        agreedPrice: order.totalAmount,
        currency: 'INR',
        agreedDeadline: order.deadline,
        acceptedAt: new Date(),
        expiresAt,
        snapshot: {
          title: order.projectTitle,
          description: order.requirementsText ?? '',
          requirements: order.requirementsText ?? '',
          attachments: [],
        },
        metadata: {
          platformVersion: '1.0.0',
          createdBy: new Types.ObjectId(clientId),
        },
      }, session);

      // Transition Contract to ACTIVE since payment is verified
      await this.contractsService.activateContract(contract._id.toString(), session);

      order.contractId = contract._id as any;

      await this.addActivityLog(
        (order as any)._id.toString(),
        'system',
        'Payment verified. Project has officially started!',
      );

      const result = await order.save({ session });

      // Record ESCROW_CREDIT only for the requestOrder→acceptOrder→pay flow.
      // createFromGig and createFromProposal already record ESCROW_CREDIT at order creation —
      // recording it again here would double-credit the client's escrow.
      // The requestOrder flow moves through AWAITING_PAYMENT (no prior ledger entry),
      // so we detect it using preUpdateStatus captured before the in-memory mutation.
      if (preUpdateStatus === FreelanceOrderStatus.AWAITING_PAYMENT) {
        await this.ledgerService.recordTransaction(
          {
            userId: order.clientId.toString(),
            orderId: (order as any)._id.toString(),
            contractId: contract._id,
            type: LedgerTransactionType.ESCROW_CREDIT,
            amount: order.totalAmount,
            description: `Escrow funded for project: ${order.projectTitle}`,
          },
          session,
        );
      }

      await session.commitTransaction();

      this.freelanceGateway.emitOrderUpdate(orderId, 'workroom.activated', {
        orderId,
        startedAt: result.startedAt,
        status: result.status,
      });

      // ── Unified Workroom Conversation (non-blocking) ────────────────────────
      // This is secondary to order activation — a failure here must never fail
      // the order. We fire-and-forget with full error capture.
      setImmediate(async () => {
        try {
          const clientIdStr = order.clientId.toString();
          const freelancerIdStr = order.freelancerId.toString();
          const orderMongoId = (result as any)._id;

          // a) Archive the old GENERAL_CHAT between this client-freelancer pair
          const generalChat = await this.conversationsService.findGeneralChatBetween(
            clientIdStr,
            freelancerIdStr,
          );
          if (generalChat) {
            await this.conversationsService.setFreelanceStatus(
              (generalChat as any)._id.toString(),
              FreelanceConversationStatus.ARCHIVED,
            );
            this.logger.log(
              `[activateOrder] Archived GENERAL_CHAT ${
                (generalChat as any)._id
              } for order ${orderId}`,
            );
          } else {
            this.logger.warn(
              `[activateOrder] No GENERAL_CHAT found between client ${clientIdStr} ` +
              `and freelancer ${freelancerIdStr} — skipping archive step`,
            );
          }

          // b) Create a new WORKROOM_CHAT conversation for this order
          //    creatorId = clientId (the person who paid / activated the order)
          const workroomConversation = await this.conversationsService.create(
            {
              type: ConversationType.WORKROOM_CHAT,
              participantIds: [freelancerIdStr],
              clientUserId: clientIdStr,
              sellerUserId: freelancerIdStr,
              role: 'client',
            },
            clientIdStr,
          );

          // Set freelanceStatus and freelanceOrderId on the newly-created doc.
          // create() validates via DTO so we write them via the dedicated methods.
          const workroomConvId = (workroomConversation as any)._id.toString();
          await this.conversationsService.setFreelanceStatus(
            workroomConvId,
            FreelanceConversationStatus.MOVED_TO_WORKROOM,
          );
          await this.conversationsService.setFreelanceOrderId(
            workroomConvId,
            orderMongoId,
          );

          this.logger.log(
            `[activateOrder] Created WORKROOM_CHAT ${
              workroomConvId
            } for order ${orderId} (freelanceOrderId=${orderMongoId})`,
          );
        } catch (err) {
          this.logger.error(
            `[activateOrder] Workroom conversation setup failed for order ${orderId}: ${
              err?.message ?? err
            }`,
            err?.stack,
          );
          // Do NOT rethrow — order activation already committed successfully
        }
      });
      // ───────────────────────────────────────────────────────────────────────

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  /** ───────────────────────────────── QUERIES ───────────────────────────────── */

  async findForUser(
    userId: string,
    role: 'client' | 'freelancer',
    page = 1,
    limit = 20,
  ) {
    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;
    const matchStage =
      role === 'client'
        ? { clientId: new Types.ObjectId(userId) }
        : { freelancerId: new Types.ObjectId(userId) };

    const userLookupPipeline = [
      { $project: { firstName: 1, lastName: 1, avatar: 1 } },
    ];

    const [result] = await (this.orderModel as any).aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: safeLimit },
            { $project: { messages: 0, activityLog: 0, deliveryNote: 0 } },
            {
              $lookup: {
                from: 'users',
                localField: 'clientId',
                foreignField: '_id',
                pipeline: userLookupPipeline,
                as: '_client',
              },
            },
            {
              $lookup: {
                from: 'clientprofiles',
                localField: 'clientId',
                foreignField: 'userId',
                pipeline: [{ $project: { companyName: 1, companyLogo: 1 } }],
                as: '_clientProfile',
              },
            },
            {
              $lookup: {
                from: 'users',
                localField: 'freelancerId',
                foreignField: '_id',
                pipeline: userLookupPipeline,
                as: '_freelancer',
              },
            },
            {
              $addFields: {
                _cProfile: { $arrayElemAt: ['$_clientProfile', 0] },
                _cUser: { $arrayElemAt: ['$_client', 0] },
                _fUser: { $arrayElemAt: ['$_freelancer', 0] },
              },
            },
            {
              $addFields: {
                clientId: {
                  $cond: {
                    if: { $ne: ['$_cUser', null] },
                    then: {
                      $mergeObjects: [
                        '$_cUser',
                        {
                          companyName: '$_cProfile.companyName',
                          companyLogo: '$_cProfile.companyLogo',
                          clientProfile: '$_cProfile',
                          avatar: {
                            $ifNull: [
                              '$_cProfile.companyLogo',
                              '$_cUser.avatar',
                            ],
                          },
                        },
                      ],
                    },
                    else: '$clientId',
                  },
                },
                freelancerId: {
                  $ifNull: ['$_fUser', '$freelancerId'],
                },
              },
            },
            {
              $project: {
                _client: 0,
                _clientProfile: 0,
                _freelancer: 0,
                _cProfile: 0,
                _cUser: 0,
                _fUser: 0,
              },
            },
          ],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]);

    const data = result?.data ?? [];
    const total = result?.totalCount?.[0]?.count ?? 0;
    return {
      data,
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async findOne(
    orderIdOrMongoId: string,
    userId: string,
    userRoles: string[] = [],
  ): Promise<FreelanceOrder> {
    const isObjectId =
      Types.ObjectId.isValid(orderIdOrMongoId) &&
      orderIdOrMongoId.length === 24;

    const query = isObjectId
      ? this.orderModel.findById(orderIdOrMongoId)
      : this.orderModel.findOne({ orderId: orderIdOrMongoId });

    const order = await query
      .populate('clientId', 'firstName lastName avatar createdAt bio')
      .populate(
        'freelancerId',
        'firstName lastName avatar professionalHeadline',
      )
      .populate(
        'projectId',
        'description budgetMin budgetMax durationDays skillsRequired',
      )
      .populate('gigId', 'title description')
      .populate('contractId')
      .lean();

    if (!order) throw new NotFoundException('Order not found');

    // Fetch decoupled data
    const [messages, activityLog] = await Promise.all([
      this.workroomMessageModel
        .find({ orderId: (order as any)._id })
        .sort({ createdAt: 1 })
        .lean(),
      this.activityLogModel
        .find({ orderId: (order as any)._id })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    (order as any).messages = messages;
    (order as any).activityLog = activityLog;

    if ((order as any).clientId?._id) {
      try {
        const clientProfile = await this.orderModel.db
          .collection('clientprofiles')
          .findOne({ userId: (order as any).clientId._id });
        if (clientProfile) {
          (order as any).clientId.companyName = clientProfile.companyName;
          (order as any).clientId.companyLogo = clientProfile.companyLogo;
          (order as any).clientId.clientProfile = clientProfile;
          if (clientProfile.companyLogo) {
            (order as any).clientId.avatar = clientProfile.companyLogo;
          }
        }
      } catch (err) {
        // ignore fallback errors
      }
    }

    // Fetch freelancer's SellerProfile to get up-to-date avatar/title
    if ((order as any).freelancerId?._id) {
      try {
        const sellerProfile = await this.orderModel.db
          .collection('freelancerprofiles')
          .findOne(
            { userId: (order as any).freelancerId._id },
            { projection: { avatar: 1, professionalTitle: 1 } },
          );
        if (sellerProfile) {
          (order as any).freelancerId.sellerAvatar = sellerProfile.avatar || null;
          (order as any).freelancerId.professionalTitle = sellerProfile.professionalTitle || null;
          // If user has no avatar set, use sellerProfile avatar
          if (!((order as any).freelancerId.avatar) && sellerProfile.avatar) {
            (order as any).freelancerId.avatar = sellerProfile.avatar;
          }
        }
      } catch (err) {
        // ignore fallback errors
      }
    }

    const clientIdStr =
      (order as any).clientId?._id?.toString() || order.clientId?.toString();
    const freelancerIdStr =
      (order as any).freelancerId?._id?.toString() ||
      order.freelancerId?.toString();
    const isParticipant = clientIdStr === userId || freelancerIdStr === userId;
    const isAdmin =
      userRoles.includes('ADMIN') || userRoles.includes('SUPER_ADMIN');
    if (!isParticipant && !isAdmin)
      throw new ForbiddenException('Access denied');

    return order as FreelanceOrder;
  }

  /** ───────────────────────────────── WORKROOM ACTIONS ───────────────────────────────── */

  async submitRequirements(
    orderId: string,
    clientId: string,
    dto: SubmitRequirementsDto,
  ) {
    const order = await this.getOrderForClient(orderId, clientId);
    this.validateTransition(
      order.status as FreelanceOrderStatus,
      FreelanceOrderStatus.IN_PROGRESS,
    );
    if (order.requirementsSubmitted)
      throw new BadRequestException('Requirements already submitted');

    order.requirementsText = this.sanitizeText(dto.requirementsText);
    order.requirementsSubmitted = true;
    order.status = FreelanceOrderStatus.IN_PROGRESS;

    await this.addActivityLog(
      (order as any)._id.toString(),
      'system',
      'Client submitted project requirements. Work can now begin.',
      'System',
    );

    // Set first milestone to in-progress
    if (order.milestones.length > 0) {
      order.milestones[0].status = 'in-progress';
    }

    return order.save();
  }

  async sendMessage(
    orderId: string,
    senderId: string,
    role: 'client' | 'freelancer',
    dto: SendMessageDto,
    userRoles: string[] = [],
  ) {
    const isObjectId = Types.ObjectId.isValid(orderId) && orderId.length === 24;
    const order = isObjectId
      ? await this.orderModel.findById(orderId)
      : await this.orderModel.findOne({ orderId });

    if (!order) throw new NotFoundException('Order not found');
    this.requireParticipant(order, senderId);

    const sender = await this.userModel
      .findById(senderId)
      .select('firstName lastName')
      .lean();
    const senderName = sender
      ? `${sender.firstName} ${sender.lastName}`.trim()
      : 'User';

    await this.orderModel.updateOne(
      { _id: order._id },
      { $set: { updatedAt: new Date() } },
    );

    const newMessage = await this.saveWorkroomMessage(
      {
        orderId: (order as any)._id.toString(),
        text: dto.text,
        attachments: dto.attachments || [],
        milestoneId: dto.milestoneId,
      },
      senderId,
      senderName,
      role,
    );

    await this.addActivityLog(
      (order as any)._id.toString(),
      'message',
      `${senderName} sent a message${dto.milestoneId ? ' regarding a milestone' : ''}`,
    );

    const result = await this.findOne(
      (order as any)._id.toString(),
      senderId,
      userRoles,
    );
    this.freelanceGateway.emitOrderUpdate(orderId, 'new_message', newMessage);

    // Notify recipient
    const recipientId =
      role === 'client'
        ? order.freelancerId.toString()
        : order.clientId.toString();
    this.eventEmitter.emit('order.status_updated', {
      recipientId,
      orderId,
      status: 'new_message',
      projectTitle: order.projectTitle,
    });

    return result;
  }

  async updateMilestone(
    orderId: string,
    freelancerId: string,
    dto: UpdateMilestoneDto,
  ) {
    if (!Types.ObjectId.isValid(dto.milestoneId))
      throw new BadRequestException('Invalid milestone ID');

    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      // Verify ownership and fetch current milestone title/status
      const orderCheck = await this.getOrderForFreelancer(
        orderId,
        freelancerId,
        session,
      );
      const milestone = (orderCheck.milestones as any).id(dto.milestoneId);
      if (!milestone) throw new NotFoundException('Milestone not found');
      const previousStatus = milestone.status;

      // Build atomic $set fields for the target milestone
      const milestoneSetFields: Record<string, any> = {
        'milestones.$[m].status': dto.status,
      };
      if (dto.status === 'completed') {
        milestoneSetFields['milestones.$[m].completedAt'] = new Date();
      }

      // Atomically update the milestone status and push the activity log entry
      const updated = await this.orderModel.findOneAndUpdate(
        { _id: orderCheck._id },
        { $set: milestoneSetFields },
        {
          arrayFilters: [{ 'm._id': new Types.ObjectId(dto.milestoneId) }],
          new: true,
          session,
        },
      );

      await this.addActivityLog(
        orderCheck._id.toString(),
        'milestone',
        `Milestone "${milestone.title}" updated from ${previousStatus} to ${dto.status}`,
        undefined,
        dto.milestoneId,
        session,
      );
      if (!updated) throw new NotFoundException('Order not found after update');

      // Auto-activate the next milestone atomically
      if (dto.status === 'completed') {
        const idx = updated.milestones.findIndex(
          (m: any) => m._id.toString() === dto.milestoneId,
        );
        if (idx !== -1 && idx + 1 < updated.milestones.length) {
          const nextId = (updated.milestones[idx + 1] as any)._id;
          await this.orderModel.findOneAndUpdate(
            { _id: updated._id },
            { $set: { 'milestones.$[next].status': 'in-progress' } },
            { arrayFilters: [{ 'next._id': nextId }], session },
          );
        }
      }

      // Re-fetch final state to check overall completion
      const finalOrder = await this.orderModel
        .findById(updated._id)
        .session(session);
      if (!finalOrder)
        throw new NotFoundException('Order disappeared during transaction');

      const allDone = finalOrder.milestones.every(
        (m: any) => m.status === 'completed',
      );
      if (allDone) {
        await this.orderModel.findOneAndUpdate(
          { _id: finalOrder._id },
          {
            $set: {
              status: FreelanceOrderStatus.COMPLETED,
              completedAt: new Date(),
            },
          },
          { session },
        );
        await this.addActivityLog(
          finalOrder._id.toString(),
          'system',
          'All milestones completed. Order marked as Completed.',
          undefined,
          undefined,
          session,
        );
        await this.handleOrderCompletion(
          finalOrder.freelancerId.toString(),
          finalOrder.totalAmount,
          session,
          (finalOrder as any).gigId,
        );
      }

      await session.commitTransaction();

      // Emit the final persisted state
      const result = await this.orderModel.findById(updated._id).lean();
      this.freelanceGateway.emitOrderUpdate(
        finalOrder.orderId,
        'order_updated',
        result,
      );

      // Activity notifications when all milestones complete via individual milestone updates
      if (finalOrder.milestones.every((m: any) => m.status === 'completed')) {
        const sellerNet = Math.round(
          finalOrder.totalAmount / PLATFORM_FEE_MULTIPLIER,
        );
        this.emitFreelanceActivity({
          recipientId: finalOrder.freelancerId.toString(),
          actorId: finalOrder.clientId.toString(),
          type: 'freelance_payment_released',
          entityId: (finalOrder as any)._id.toString(),
          content: `₹${sellerNet.toLocaleString()} released for "${finalOrder.projectTitle}"`,
          metadata: { orderId: finalOrder.orderId, amount: sellerNet },
        });
        this.emitFreelanceActivity({
          recipientId: finalOrder.clientId.toString(),
          actorId: finalOrder.freelancerId.toString(),
          type: 'freelance_order_completed',
          entityId: (finalOrder as any)._id.toString(),
          content: `Order "${finalOrder.projectTitle}" has been completed`,
          metadata: { orderId: finalOrder.orderId },
        });
      }

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  async submitDelivery(
    orderId: string,
    freelancerId: string,
    dto: SubmitDeliveryDto,
  ) {
    try {
      const order = await this.getOrderForFreelancer(orderId, freelancerId);
      this.validateTransition(
        order.status as FreelanceOrderStatus,
        FreelanceOrderStatus.UNDER_REVIEW,
      );

      const freelancer = await this.userModel
        .findById(freelancerId)
        .select('firstName lastName')
        .lean();
      const freelancerName = freelancer
        ? `${freelancer.firstName} ${freelancer.lastName}`.trim()
        : 'Freelancer';

      order.status = FreelanceOrderStatus.UNDER_REVIEW;
      order.deliveryNote = dto.note;
      order.deliveryUrl = dto.deliveryUrl;
      order.deliveryFiles = dto.attachments || []; // Cast for Mongoose
      order.deliveredAt = new Date();

      await this.addActivityLog(
        (order as any)._id.toString(),
        'delivery',
        'Freelancer submitted the final delivery for review.',
      );

      await this.saveWorkroomMessage(
        {
          orderId: (order as any)._id.toString(),
          text: `📦 **Delivery Submitted**\n\n${dto.note}`,
          attachments: dto.attachments || [],
        },
        freelancerId,
        freelancerName,
        'system',
      );

      const result = await order.save();

      try {
        this.freelanceGateway.emitOrderUpdate(
          order.orderId,
          'order_updated',
          result.toObject(),
        );
      } catch (gatewayErr) {
        this.logger.warn(
          `Failed to broadcast order update: ${gatewayErr.message}`,
        );
      }

      // Notify Client
      try {
        this.eventEmitter.emit('delivery.submitted', {
          clientId: order.clientId.toString(),
          orderId: order.orderId,
          projectTitle: order.projectTitle,
        });
      } catch (emitterErr) {
        this.logger.warn(
          `Failed to emit delivery event: ${emitterErr.message}`,
        );
      }

      return result;
    } catch (error) {
      this.logger.error(
        `FATAL: submitDelivery failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async requestRevision(
    orderId: string,
    clientId: string,
    dto: RequestRevisionDto,
  ) {
    // Validate order access and state machine transition first
    const existing = await this.getOrderForClient(orderId, clientId);
    this.validateTransition(
      existing.status as FreelanceOrderStatus,
      FreelanceOrderStatus.REVISION_REQUESTED,
    );

    // Atomically increment revisionsUsed only if still under the limit —
    // prevents two concurrent requests both passing the JS-level check and exceeding the cap.
    const isObjectId = Types.ObjectId.isValid(orderId) && orderId.length === 24;
    const matchFilter = {
      ...(isObjectId ? { _id: new Types.ObjectId(orderId) } : { orderId }),
      clientId: new Types.ObjectId(clientId),
      $expr: { $lt: ['$revisionsUsed', '$revisionsAllowed'] },
    };
    const order = await this.orderModel.findOneAndUpdate(
      matchFilter as any,
      { $inc: { revisionsUsed: 1 } },
      { new: true },
    );

    if (!order) {
      throw new BadRequestException('Revision limit reached for this order');
    }

    const client = await this.userModel
      .findById(clientId)
      .select('firstName lastName')
      .lean();
    const clientName = client
      ? `${client.firstName} ${client.lastName}`.trim()
      : 'Client';

    order.status = FreelanceOrderStatus.REVISION_REQUESTED;

    await this.addActivityLog(
      (order as any)._id.toString(),
      'revision',
      `Client requested revision #${(order as any).revisionsUsed}: "${dto.reason}"`,
    );

    await this.saveWorkroomMessage(
      {
        orderId: (order as any)._id.toString(),
        text: `🔄 **Revision Requested**\n\n${dto.reason}`,
        attachments: [],
      },
      clientId,
      clientName,
      'system',
    );

    const result = await order.save();
    this.freelanceGateway.emitOrderUpdate(
      order.orderId,
      'order_updated',
      result,
    );

    // Notify Freelancer
    this.eventEmitter.emit('order.status_updated', {
      recipientId: order.freelancerId.toString(),
      orderId: order.orderId,
      status: 'revision_requested',
      projectTitle: order.projectTitle,
    });

    return result;
  }

  async releaseMilestone(
    orderId: string,
    milestoneId: string,
    clientId: string,
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      // Verify order access first (throws ForbiddenException if not the client)
      const order = await this.getOrderForClient(orderId, clientId, session);

      // Validate order is in a releasable state
      const releasableStatuses: FreelanceOrderStatus[] = [
        FreelanceOrderStatus.IN_PROGRESS,
        FreelanceOrderStatus.UNDER_REVIEW,
        FreelanceOrderStatus.COMPLETED,
      ];
      if (!releasableStatuses.includes(order.status as FreelanceOrderStatus)) {
        throw new BadRequestException(
          `Cannot release escrow for an order with status: ${order.status}`,
        );
      }

      // Atomically flip milestone status from a non-completed state to 'completed'.
      // If two concurrent requests both reach here, only one will match the filter
      // (milestones.$.status != completed) and proceed — the other gets null.
      const updated = await this.orderModel.findOneAndUpdate(
        {
          _id: (order as any)._id,
          'milestones._id': new Types.ObjectId(milestoneId),
          'milestones.$.status': { $ne: 'completed' },
        },
        {
          $set: {
            'milestones.$.status': 'completed',
            'milestones.$.completedAt': new Date(),
          },
        },
        { session, new: false },
      );

      if (!updated) {
        await session.abortTransaction();
        // Distinguish between not found and already released
        const milestone = (order.milestones as any).id(milestoneId);
        if (!milestone) throw new NotFoundException('Milestone not found');
        throw new BadRequestException('Milestone has already been released');
      }

      // Re-fetch within session for accurate milestone data
      const freshOrder = await this.orderModel
        .findById((order as any)._id)
        .session(session);
      if (!freshOrder) throw new NotFoundException('Order not found');
      const milestone = (freshOrder.milestones as any).id(milestoneId);
      if (!milestone)
        throw new NotFoundException('Milestone not found after update');

      // milestone.status already set atomically above — do NOT re-assign here

      // milestone.amount = base * PLATFORM_FEE_MULTIPLIER (includes surcharge). Fee = the surcharge.
      const amount = milestone.amount;
      const milestoneBase = Math.round(amount / PLATFORM_FEE_MULTIPLIER);
      const feeAmount = amount - milestoneBase;
      const milestoneNet = milestoneBase;

      const clientMongoId =
        (freshOrder.clientId as any)._id?.toString() ||
        freshOrder.clientId.toString();
      const freelancerMongoId =
        (freshOrder.freelancerId as any)._id?.toString() ||
        freshOrder.freelancerId.toString();
      const orderMongoId =
        (freshOrder as any)._id?.toString() || (freshOrder as any).id;

      const milestoneBasePaise = Math.round(amount * 100);
      const feePaise = Math.round(feeAmount * 100);
      const milestoneNetPaise = milestoneBasePaise - feePaise;
      const financialEventId = `evt_rel_${orderMongoId}_${milestoneId}_${Date.now()}`;

      const clearsAt = new Date();
      clearsAt.setDate(clearsAt.getDate() + MILESTONE_CLEARANCE_DAYS);

      // Balanced Double-Entry Batch for Milestone Release
      await this.ledgerService.recordTransactionBatch(
        [
          {
            financialEventId,
            accountId: LedgerAccountType.ESCROW_ACCOUNT,
            direction: LedgerDirection.DEBIT,
            amountPaise: milestoneBasePaise,
            userId: clientMongoId,
            orderId: orderMongoId,
            contractId: freshOrder.contractId,
            type: LedgerTransactionType.ESCROW_DEBIT,
            description: `Escrow released for milestone: ${milestone.title}`,
          },
          {
            financialEventId,
            accountId: LedgerAccountType.SELLER_PAYABLE,
            direction: LedgerDirection.CREDIT,
            amountPaise: milestoneNetPaise,
            userId: freelancerMongoId,
            orderId: orderMongoId,
            contractId: freshOrder.contractId,
            type: LedgerTransactionType.SELLER_PAYOUT,
            description: `Payment cleared for milestone: ${milestone.title}`,
            clearsAt,
            isCleared: false,
          },
          {
            financialEventId,
            accountId: LedgerAccountType.PLATFORM_REVENUE,
            direction: LedgerDirection.CREDIT,
            amountPaise: feePaise,
            userId: freelancerMongoId,
            orderId: orderMongoId,
            contractId: freshOrder.contractId,
            type: LedgerTransactionType.FEE_DEDUCTION,
            description: `Platform fee (10%) for milestone: ${milestone.title}`,
            clearsAt,
            isCleared: true,
          },
        ],
        session,
      );

      await this.addActivityLog(
        freshOrder._id.toString(),
        'payment',
        `Escrow released for milestone: ${milestone.title}. Payout initiated.`,
        undefined,
        undefined,
        session,
      );

      const allDone = freshOrder.milestones.every(
        (m: any) => m.status === 'completed',
      );
      if (allDone) {
        freshOrder.status = FreelanceOrderStatus.COMPLETED;
        freshOrder.completedAt = new Date();
        if (freshOrder.contractId) {
          try {
            await this.contractsService.completeContract(freshOrder.contractId.toString(), session);
          } catch (contractErr: any) {
            this.logger.warn(`Could not sync contract completion: ${contractErr?.message}`);
          }
        }
      } else {
        freshOrder.status = FreelanceOrderStatus.IN_PROGRESS;
      }

      const result = await freshOrder.save({ session });

      await session.commitTransaction();

      this.freelanceGateway.emitOrderUpdate(
        freshOrder.orderId,
        'order_updated',
        result,
      );
      this.freelanceGateway.emitOrderUpdate(
        freshOrder.orderId,
        'delivery.approved',
        { milestoneId },
      );
      this.freelanceGateway.emitToUser(
        freshOrder.freelancerId.toString(),
        'payment:funds_released',
        {
          orderId: freshOrder.orderId,
          milestoneId,
          amount: milestoneNet,
          projectTitle: freshOrder.projectTitle,
          timestamp: new Date().toISOString(),
        },
      );

      this.eventEmitter.emit('order.status_updated', {
        recipientId: freshOrder.freelancerId.toString(),
        orderId: freshOrder.orderId,
        status: 'milestone_funded',
        projectTitle: freshOrder.projectTitle,
      });

      // Activity: per-milestone payment notification
      this.emitFreelanceActivity({
        recipientId: freshOrder.freelancerId.toString(),
        actorId: clientMongoId,
        type: 'freelance_payment_released',
        entityId: (freshOrder as any)._id.toString(),
        content: `₹${milestoneNet.toLocaleString()} released for milestone "${milestone.title}"`,
        metadata: {
          orderId: freshOrder.orderId,
          milestoneId,
          amount: milestoneNet,
        },
      });

      // If all milestones complete, also notify both parties the order is done
      if (allDone) {
        this.emitFreelanceActivity({
          recipientId: freshOrder.clientId.toString(),
          actorId: freshOrder.freelancerId.toString(),
          type: 'freelance_order_completed',
          entityId: (freshOrder as any)._id.toString(),
          content: `Order "${freshOrder.projectTitle}" has been completed`,
          metadata: { orderId: freshOrder.orderId },
        });
      }

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  async completeOrder(
    orderId: string,
    clientId: string,
    isAdmin = false,
    skipLedger = false,
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      let order: FreelanceOrderDocument | null;
      if (isAdmin) {
        const isObjectId =
          Types.ObjectId.isValid(orderId) && orderId.length === 24;
        const q = isObjectId
          ? this.orderModel.findById(orderId)
          : this.orderModel.findOne({ orderId });
        order = (await q.session(session)) as FreelanceOrderDocument | null;
        if (!order) throw new NotFoundException('Order not found');
      } else {
        order = await this.getOrderForClient(orderId, clientId, session);
      }
      this.validateTransition(
        order.status as FreelanceOrderStatus,
        FreelanceOrderStatus.COMPLETED,
      );

      order.status = FreelanceOrderStatus.COMPLETED;
      order.completedAt = new Date();

      order.milestones.forEach((m: any) => (m.status = 'completed'));

      await this.addActivityLog(
        order._id.toString(),
        'system',
        'Client approved the delivery. Order completed.',
      );

      // totalAmount stored in DB = base price * PLATFORM_FEE_MULTIPLIER (includes client surcharge).
      // Fee = the surcharge itself (total - base), so seller always receives their full asking price.
      const total = order.totalAmount;
      const baseAmount = Math.round(total / PLATFORM_FEE_MULTIPLIER); // seller's original price
      const feeAmount = total - baseAmount; // platform fee (the 10% surcharge)
      const sellerNet = baseAmount;

      const clientMongoId =
        (order.clientId as any)._id?.toString() || order.clientId.toString();
      const freelancerMongoId =
        (order.freelancerId as any)._id?.toString() ||
        order.freelancerId.toString();
      const orderMongoId = (order as any)._id?.toString() || (order as any).id;

      if (!skipLedger) {
        const totalBasePaise = Math.round(total * 100);
        const feePaise = Math.round(feeAmount * 100);
        const sellerNetPaise = totalBasePaise - feePaise;
        const financialEventId = `evt_comp_${orderMongoId}_${Date.now()}`;

        const clearsAt = new Date();
        clearsAt.setDate(clearsAt.getDate() + ORDER_CLEARANCE_DAYS);

        // Balanced Double-Entry Batch for Full Order Completion
        await this.ledgerService.recordTransactionBatch(
          [
            {
              financialEventId,
              accountId: LedgerAccountType.ESCROW_ACCOUNT,
              direction: LedgerDirection.DEBIT,
              amountPaise: totalBasePaise,
              userId: clientMongoId,
              orderId: orderMongoId,
              contractId: order.contractId,
              type: LedgerTransactionType.ESCROW_DEBIT,
              description: `Escrow released for order ${order.orderId}`,
            },
            {
              financialEventId,
              accountId: LedgerAccountType.SELLER_PAYABLE,
              direction: LedgerDirection.CREDIT,
              amountPaise: sellerNetPaise,
              userId: freelancerMongoId,
              orderId: orderMongoId,
              contractId: order.contractId,
              type: LedgerTransactionType.SELLER_PAYOUT,
              description: `Payment allocated for order ${order.orderId}`,
              clearsAt,
              isCleared: false,
            },
            {
              financialEventId,
              accountId: LedgerAccountType.PLATFORM_REVENUE,
              direction: LedgerDirection.CREDIT,
              amountPaise: feePaise,
              userId: freelancerMongoId,
              orderId: orderMongoId,
              contractId: order.contractId,
              type: LedgerTransactionType.FEE_DEDUCTION,
              description: `Platform fee (10%) for order ${order.orderId}`,
              clearsAt,
              isCleared: true,
            },
          ],
          session,
        );
      }

      // Always update seller profile stats regardless of skipLedger
      await this.handleOrderCompletion(
        freelancerMongoId,
        sellerNet,
        session,
        (order as any).gigId,
      );
      if (order.contractId) {
        await this.contractsService.completeContract(order.contractId.toString(), session);
      }
      const result = await order.save({ session });

      await session.commitTransaction();

      this.freelanceGateway.emitOrderUpdate(
        order.orderId,
        'order_updated',
        result,
      );
      this.freelanceGateway.emitToUser(
        freelancerMongoId,
        'payment:funds_released',
        {
          orderId: order.orderId,
          amount: sellerNet,
          projectTitle: order.projectTitle,
          timestamp: new Date().toISOString(),
        },
      );

      this.eventEmitter.emit('order.status_updated', {
        recipientId: order.freelancerId.toString(),
        orderId: order.orderId,
        status: 'completed',
        projectTitle: order.projectTitle,
      });

      // Activity: payment released to seller
      this.emitFreelanceActivity({
        recipientId: freelancerMongoId,
        actorId: order.clientId.toString(),
        type: 'freelance_payment_released',
        entityId: (order as any)._id.toString(),
        content: `₹${Math.round(sellerNet).toLocaleString()} released for "${order.projectTitle}"`,
        metadata: { orderId: order.orderId, amount: sellerNet },
      });
      // Activity: order completed — notify client too
      this.emitFreelanceActivity({
        recipientId: order.clientId.toString(),
        actorId: freelancerMongoId,
        type: 'freelance_order_completed',
        entityId: (order as any)._id.toString(),
        content: `Order "${order.projectTitle}" has been completed`,
        metadata: { orderId: order.orderId },
      });

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  async cancelAndRefund(
    orderId: string,
    performerId: string,
    isAdmin: boolean = false,
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      const isObjectId =
        Types.ObjectId.isValid(orderId) && orderId.length === 24;
      const order = isObjectId
        ? await this.orderModel.findById(orderId).session(session)
        : await this.orderModel.findOne({ orderId }).session(session);

      if (!order) throw new NotFoundException('Order not found');

      if (!isAdmin) {
        if (order.clientId.toString() !== performerId.toString())
          throw new ForbiddenException('Not authorized');
        const cancellableByClient = [
          FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE, // client can retract an unanswered request
          FreelanceOrderStatus.AWAITING_PAYMENT, // accepted but client hasn't paid yet
          FreelanceOrderStatus.PENDING_REQUIREMENTS, // paid, awaiting requirements submission
        ];
        if (
          !cancellableByClient.includes(order.status as FreelanceOrderStatus)
        ) {
          throw new BadRequestException(
            'Cannot cancel order after work has started',
          );
        }
      }

      this.validateTransition(
        order.status as FreelanceOrderStatus,
        FreelanceOrderStatus.CANCELLED,
      );

      order.status = FreelanceOrderStatus.CANCELLED;
      await this.addActivityLog(
        order._id.toString(),
        'system',
        `Order cancelled by ${isAdmin ? 'Administrator' : 'Client'}.${order.isPaid ? ' Refund initiated.' : ''}`,
        undefined,
        undefined,
        session,
      );

      const clientId = order.clientId.toString();
      const orderMongoId = order._id.toString();

      // Only reverse escrow and issue refund when payment was actually taken
      if (order.isPaid) {
        const totalRefundPaise = Math.round(order.totalAmount * 100);
        const financialEventId = `evt_ref_${orderMongoId}_${Date.now()}`;

        await this.ledgerService.recordTransactionBatch(
          [
            {
              financialEventId,
              accountId: LedgerAccountType.ESCROW_ACCOUNT,
              direction: LedgerDirection.DEBIT,
              amountPaise: totalRefundPaise,
              userId: clientId,
              orderId: orderMongoId,
              contractId: order.contractId,
              type: LedgerTransactionType.ESCROW_DEBIT,
              description: `Escrow reversed due to cancellation of order ${order.orderId}`,
            },
            {
              financialEventId,
              accountId: LedgerAccountType.CLIENT_CLEARING,
              direction: LedgerDirection.CREDIT,
              amountPaise: totalRefundPaise,
              userId: clientId,
              orderId: orderMongoId,
              contractId: order.contractId,
              type: LedgerTransactionType.REFUND,
              description: `Refund processed for order ${order.orderId}`,
            },
          ],
          session,
        );
      }

      if (order.contractId) {
        await this.contractsService.cancelContract(order.contractId.toString(), session);
      }
      const result = await order.save({ session });

      await session.commitTransaction();

      // Initiate real Razorpay refund AFTER DB commit so ledger is consistent even if
      // the Razorpay call fails. Failed refunds are persisted for scheduler retry.
      // Guard: only trigger for paid orders — unpaid cancellations have no Razorpay transaction.
      if (order.isPaid && order.razorpayPaymentId) {
        try {
          await this.razorpay.payments.refund(order.razorpayPaymentId, {
            amount: order.totalAmount * 100, // paise — full amount
            speed: 'normal',
            notes: { orderId: order.orderId, reason: 'order_cancelled' },
          });
          this.logger.log(
            `Razorpay refund initiated for payment ${order.razorpayPaymentId}`,
          );
        } catch (rzpErr: any) {
          this.logger.error(
            `Razorpay refund failed for ${order.razorpayPaymentId}: ${rzpErr.message}`,
            rzpErr.stack,
          );
          // Persist for scheduler retry — prevents silent fund loss
          await this.failedRefundModel
            .create({
              orderId: order.orderId,
              razorpayPaymentId: order.razorpayPaymentId,
              amount: order.totalAmount,
              reason: RefundReason.ORDER_CANCELLED,
              lastAttemptAt: new Date(),
              lastError: rzpErr.message,
            })
            .catch((e: any) =>
              this.logger.error(
                `Failed to persist refund retry record: ${e.message}`,
              ),
            );
        }
      }

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  /** Public helper for disputes service to fire a gateway refund without a full cancel flow */
  async triggerGatewayRefund(
    razorpayPaymentId: string,
    amount: number,
    orderId: string,
    reason: RefundReason = RefundReason.DISPUTE_PARTIAL,
  ) {
    try {
      await this.razorpay.payments.refund(razorpayPaymentId, {
        amount: amount * 100,
        speed: 'normal',
        notes: { orderId, reason: 'dispute_refund' },
      });
      this.logger.log(
        `Gateway refund ₹${amount} initiated for payment ${razorpayPaymentId}`,
      );
    } catch (err: any) {
      this.logger.error(
        `Gateway refund failed for ${razorpayPaymentId}: ${err.message}`,
        err.stack,
      );
      // Persist for scheduler retry so the failure is not silently dropped
      await this.failedRefundModel
        .create({
          orderId,
          razorpayPaymentId,
          amount,
          reason,
          lastAttemptAt: new Date(),
          lastError: err.message,
        })
        .catch((e: any) =>
          this.logger.error(
            `Failed to persist refund retry record: ${e.message}`,
          ),
        );
      throw err;
    }
  }

  /** Called by the scheduler to retry Razorpay refunds that previously failed */
  async retryFailedRefunds(): Promise<void> {
    const pending = await this.failedRefundModel
      .find({
        resolved: false,
        requiresManualReview: false,
        retryCount: { $lt: MAX_REFUND_RETRY_ATTEMPTS },
      })
      .lean();

    if (pending.length === 0) return;
    this.logger.log(
      `[RefundRetry] ${pending.length} failed refund(s) queued for retry`,
    );

    await Promise.allSettled(
      pending.map(async (record: any) => {
        try {
          await this.razorpay.payments.refund(record.razorpayPaymentId, {
            amount: record.amount * 100,
            speed: 'normal',
            notes: { orderId: record.orderId, reason: record.reason },
          });
          await this.failedRefundModel.updateOne(
            { _id: record._id },
            { $set: { resolved: true, lastAttemptAt: new Date() } },
          );
          this.logger.log(
            `[RefundRetry] Refund succeeded for ${record.razorpayPaymentId}`,
          );
        } catch (err: any) {
          const newCount = record.retryCount + 1;
          const exhausted = newCount >= MAX_REFUND_RETRY_ATTEMPTS;
          await this.failedRefundModel.updateOne(
            { _id: record._id },
            {
              $set: {
                retryCount: newCount,
                lastAttemptAt: new Date(),
                lastError: err.message,
                requiresManualReview: exhausted,
              },
            },
          );
          if (exhausted) {
            this.logger.error(
              `[RefundRetry] Refund for ${record.razorpayPaymentId} exhausted ${MAX_REFUND_RETRY_ATTEMPTS} attempts — flagged for manual review`,
            );
          } else {
            this.logger.warn(
              `[RefundRetry] Refund retry ${newCount}/${MAX_REFUND_RETRY_ATTEMPTS} failed for ${record.razorpayPaymentId}: ${err.message}`,
            );
          }
        }
      }),
    );
  }

  /** ───────────────────────────────── ANALYTICS ───────────────────────────────── */

  async getSellerAnalytics(freelancerId: string) {
    const now = new Date();
    const last6Months = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const fid = new Types.ObjectId(freelancerId);

    // Fetch ledger aggregation for accurate financial numbers
    const financialStats = await this.ledgerModel.aggregate([
      { $match: { userId: fid } },
      {
        $group: {
          _id: null,
          lifetimeEarnings: {
            $sum: {
              $cond: [
                { $eq: ['$type', LedgerTransactionType.SELLER_PAYOUT] },
                '$amount',
                0,
              ],
            },
          },
          withdrawnAmount: {
            $sum: {
              $cond: [
                { $eq: ['$type', LedgerTransactionType.WALLET_DEBIT] },
                { $abs: '$amount' },
                0,
              ],
            },
          },
          pendingClearance: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$type', LedgerTransactionType.SELLER_PAYOUT] },
                    { $eq: ['$isCleared', false] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
        },
      },
    ]);

    const [monthlyRaw, completedOrders, activeCount, sellerProfile, wallet] =
      await Promise.all([
        (this.orderModel as any).aggregate([
          {
            $match: {
              freelancerId: fid,
              status: FreelanceOrderStatus.COMPLETED,
              completedAt: { $gte: last6Months },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%m-%Y', date: '$completedAt' } },
              earnings: { $sum: '$totalAmount' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        this.orderModel.countDocuments({
          freelancerId: fid,
          status: FreelanceOrderStatus.COMPLETED,
        } as any),
        this.orderModel.countDocuments({
          freelancerId: fid,
          status: {
            $in: [
              FreelanceOrderStatus.PENDING_REQUIREMENTS,
              FreelanceOrderStatus.IN_PROGRESS,
              FreelanceOrderStatus.DELIVERED,
              FreelanceOrderStatus.UNDER_REVIEW,
              FreelanceOrderStatus.REVISION_REQUESTED,
              FreelanceOrderStatus.AT_RISK,
              FreelanceOrderStatus.DISPUTED,
            ],
          },
        } as any),
        this.sellerModel.findOne({ userId: fid } as any).lean(),
        this.ledgerService.getWalletBalance(freelancerId),
      ]);

    const stats = financialStats[0] || {
      lifetimeEarnings: 0,
      withdrawnAmount: 0,
      pendingClearance: 0,
    };

    // Generate a map for quick access
    const rawMap = new Map(monthlyRaw.map((r: any) => [r._id, r]));
    const chartData: any[] = [];

    // Generate exactly 6 months including current
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label =
        (d.getMonth() + 1).toString().padStart(2, '0') + '-' + d.getFullYear();
      const match = rawMap.get(label) as any;

      chartData.push({
        month: label,
        // Seller earnings are totalAmount / PLATFORM_FEE_MULTIPLIER (the base budget, excluding surcharge)
        earnings: match
          ? Math.round(match.earnings / PLATFORM_FEE_MULTIPLIER)
          : 0,
        orders: match ? match.orders : 0,
      });
    }

    // Net earnings for the current month
    const currentMonthLabel =
      (now.getMonth() + 1).toString().padStart(2, '0') +
      '-' +
      now.getFullYear();
    const currentMonthMatch = rawMap.get(currentMonthLabel) as any;
    const netEarnings = currentMonthMatch
      ? Math.round(currentMonthMatch.earnings / PLATFORM_FEE_MULTIPLIER)
      : 0;

    return {
      lifetimeEarnings: stats.lifetimeEarnings,
      withdrawnAmount: stats.withdrawnAmount,
      pendingClearance: stats.pendingClearance,
      netEarnings: netEarnings, // Current month earnings
      availableBalance: wallet.availableBalance || 0,
      completedOrders,
      avgRating: sellerProfile?.avgRating || 0,
      activeOrders: activeCount,
      chartData,
    };
  }

  async getGigAnalytics(gigId: string, sellerId: string) {
    if (!Types.ObjectId.isValid(gigId)) {
      throw new BadRequestException('Invalid Gig ID format');
    }
    const gig = await this.gigModel.findById(gigId).lean();

    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId.toString())
      throw new ForbiddenException('Not your gig');

    const gOid = new Types.ObjectId(gigId);
    const now = new Date();
    const last6Months = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [facetResult] = await (this.orderModel as any).aggregate([
      { $match: { gigId: { $in: [gOid, gigId] } } },
      {
        $facet: {
          completedStats: [
            { $match: { status: FreelanceOrderStatus.COMPLETED } },
            {
              $group: {
                _id: null,
                totalEarnings: { $sum: '$totalAmount' },
                count: { $sum: 1 },
              },
            },
          ],
          monthlyRaw: [
            {
              $match: {
                status: FreelanceOrderStatus.COMPLETED,
                completedAt: { $gte: last6Months },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: '%m-%Y', date: '$completedAt' },
                },
                earnings: { $sum: '$totalAmount' },
                orders: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          activeOrders: [
            {
              $match: {
                status: {
                  $in: [
                    FreelanceOrderStatus.IN_PROGRESS,
                    FreelanceOrderStatus.UNDER_REVIEW,
                  ],
                },
              },
            },
            { $count: 'count' },
          ],
          cancelledOrders: [
            { $match: { status: FreelanceOrderStatus.CANCELLED } },
            { $count: 'count' },
          ],
        },
      },
    ]);

    // Financials: Adjust for platform fee (seller gets base amount)
    const rawTotalEarnings = facetResult?.completedStats[0]?.totalEarnings || 0;
    const totalEarnings = Math.round(
      rawTotalEarnings / PLATFORM_FEE_MULTIPLIER,
    );
    const completedOrders = facetResult?.completedStats[0]?.count || 0;
    const activeOrders = facetResult?.activeOrders[0]?.count || 0;
    const cancelledOrders = facetResult?.cancelledOrders[0]?.count || 0;

    // Monthly chart data filling (ensure 6 items for the graph)
    const rawMap = new Map(
      (facetResult?.monthlyRaw || []).map((r: any) => [r._id, r]),
    );
    const chartData: any[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label =
        (d.getMonth() + 1).toString().padStart(2, '0') + '-' + d.getFullYear();
      const match = rawMap.get(label) as any;

      chartData.push({
        month: label,
        earnings: match
          ? Math.round(match.earnings / PLATFORM_FEE_MULTIPLIER)
          : 0,
        orders: match ? match.orders : 0,
      });
    }

    return {
      gig: {
        title: gig.title,
        status: gig.status,
        rating: gig.rating,
        reviewCount: gig.reviewCount,
        orderCount: gig.orderCount,
        category: gig.category,
        delivery: gig.basicPackage?.deliveryDays || 3,
        startingPrice: gig.basicPackage?.price || 500,
      },
      stats: {
        totalEarnings,
        totalOrders: completedOrders,
        activeOrders,
        cancelledOrders,
        avgOrderValue:
          completedOrders > 0 ? Math.round(totalEarnings / completedOrders) : 0,
        fulfillmentRate:
          completedOrders > 0
            ? (completedOrders / (completedOrders + cancelledOrders)) * 100
            : 100,
        impressions: gig.views || 0,
        healthScore: Math.min(
          100,
          Math.round(
            (gig.rating / 5) * 60 +
              (completedOrders > 0
                ? completedOrders / (completedOrders + cancelledOrders)
                : 1) *
                40,
          ),
        ),
      },
      chartData,
    };
  }

  /** ───────────────────────────────── SCHEDULED TASKS ───────────────────────────────── */

  async processAutoAccepts() {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - AUTO_ACCEPT_REVIEW_DAYS);

    const overdueOrders = await this.orderModel
      .find({
        status: FreelanceOrderStatus.UNDER_REVIEW,
        deliveredAt: { $lt: threeDaysAgo },
      } as any)
      .lean();

    this.logger.log(
      `[Scheduler] Found ${overdueOrders.length} orders for auto-accept.`,
    );
    if (overdueOrders.length === 0) return;

    // Partition: orders whose milestones were all individually released (ledger already settled)
    // vs orders that still need the full completeOrder financial flow.
    const isAllReleased = (o: any) =>
      o.milestones?.length > 0 &&
      o.milestones.every(
        (m: any) => m.status === 'completed' || m.status === 'released',
      );
    const alreadyReleased = overdueOrders.filter(isAllReleased);
    const needsFinancialLogic = overdueOrders.filter((o) => !isAllReleased(o));

    // For already-released orders: ledger is settled, but seller profile stats still need updating.
    // Call completeOrder with skipLedger=true so it marks COMPLETED + updates seller profile
    // without re-running ESCROW_DEBIT / FEE_DEDUCTION / SELLER_PAYOUT.
    const allResults = await Promise.allSettled([
      ...alreadyReleased.map((order: any) =>
        this.completeOrder(
          order.orderId,
          order.clientId.toString(),
          true,
          true,
        ),
      ),
      ...needsFinancialLogic.map((order: any) =>
        this.completeOrder(
          order.orderId,
          order.clientId.toString(),
          true,
          false,
        ),
      ),
    ]);

    const allOrders = [...alreadyReleased, ...needsFinancialLogic];
    allResults.forEach((r, i) => {
      const orderId = (allOrders[i] as any).orderId;
      if (r.status === 'rejected') {
        this.logger.error(
          `[Scheduler] Failed to auto-accept order ${orderId}: ${r.reason?.message}`,
        );
      } else {
        this.logger.log(`[Scheduler] Auto-accepted order ${orderId}`);
      }
    });
  }

  async checkAtRiskMilestones() {
    const orders = await this.orderModel
      .find({
        status: FreelanceOrderStatus.IN_PROGRESS,
        'milestones.dueDate': { $lt: new Date() },
        'milestones.status': 'in-progress',
      } as any)
      .select('_id orderId clientId freelancerId projectTitle')
      .limit(500)
      .lean();

    this.logger.log(
      `[Scheduler] Found ${orders.length} orders with potential overdue milestones.`,
    );
    if (orders.length === 0) return;

    const now = new Date();

    // Batch all status updates in one bulkWrite round-trip instead of per-order updateOne
    await this.orderModel.bulkWrite(
      orders.map((o: any) => ({
        updateOne: {
          filter: { _id: o._id },
          update: {
            $set: { status: FreelanceOrderStatus.AT_RISK },
            $push: {
              activityLog: {
                type: 'system',
                text: 'Order flagged as At-Risk due to overdue milestone.',
                timestamp: now,
              },
            },
          },
        },
      })),
    );

    // Notify BOTH participants — freelancer must act, client must be kept informed
    orders.forEach((order: any) => {
      const basePayload = {
        orderId: order.orderId,
        status: 'at_risk',
        projectTitle: order.projectTitle,
      };
      this.eventEmitter.emit('order.status_updated', {
        recipientId: order.freelancerId.toString(),
        ...basePayload,
      });
      this.eventEmitter.emit('order.status_updated', {
        recipientId: order.clientId.toString(),
        ...basePayload,
      });
    });
    this.logger.log(
      `[Scheduler] Batch-marked ${orders.length} orders as AT_RISK.`,
    );
  }

  async processOrderExpirations() {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Fetch all three expiration groups in parallel
    const [pendingRequests, unfundedOrders, legacyExpired] = await Promise.all([
      this.orderModel
        .find({
          status: FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE,
          requestExpiresAt: { $lt: now },
        } as any)
        .select('_id orderId clientId freelancerId')
        .lean(),
      this.orderModel
        .find({
          status: FreelanceOrderStatus.AWAITING_PAYMENT,
          paymentExpiresAt: { $lt: now },
        } as any)
        .select('_id orderId clientId freelancerId')
        .lean(),
      this.orderModel
        .find({
          status: FreelanceOrderStatus.PENDING_REQUIREMENTS,
          createdAt: { $lt: twentyFourHoursAgo },
        } as any)
        .select('_id orderId clientId freelancerId')
        .lean(),
    ]);

    // 1. Unanswered Requests (48h) — batch update + parallel notifications
    if (pendingRequests.length > 0) {
      await this.orderModel.updateMany(
        { _id: { $in: pendingRequests.map((o: any) => o._id) } },
        {
          $set: { status: FreelanceOrderStatus.CANCELLED },
        } as any,
      );
      // Create activity logs for each cancelled request
      await Promise.all(
        pendingRequests.map((o) =>
          this.addActivityLog(
            o._id.toString(),
            'system',
            'Order request automatically cancelled due to seller inactivity (48h).',
          ),
        ),
      );
      await Promise.allSettled(
        pendingRequests.flatMap((order: any) => {
          this.freelanceGateway.emitOrderUpdate(
            order.orderId,
            'order_updated',
            { status: FreelanceOrderStatus.CANCELLED },
          );
          const reason = `Order request ${order.orderId} automatically cancelled as the seller did not respond within 48 hours.`;
          return [
            this.notificationService.create({
              recipientId: order.clientId.toString(),
              type: NotificationType.ORDER_UPDATE,
              title: 'Project Request Expired',
              message: reason,
            }),
            this.notificationService.create({
              recipientId: order.freelancerId.toString(),
              type: NotificationType.ORDER_UPDATE,
              title: 'Project Request Expired',
              message: reason,
            }),
          ];
        }),
      );
      this.logger.log(
        `[Scheduler] Expired ${pendingRequests.length} unanswered requests.`,
      );
    }

    // 2. Unfunded Orders (24h after acceptance) — batch update + parallel notifications
    if (unfundedOrders.length > 0) {
      await this.orderModel.updateMany(
        { _id: { $in: unfundedOrders.map((o: any) => o._id) } },
        {
          $set: { status: FreelanceOrderStatus.CANCELLED },
        } as any,
      );
      // Create activity logs for each cancelled order
      await Promise.all(
        unfundedOrders.map((o) =>
          this.addActivityLog(
            o._id.toString(),
            'system',
            'Order automatically cancelled due to payment timeout (24h).',
          ),
        ),
      );
      await Promise.allSettled(
        unfundedOrders.flatMap((order: any) => {
          this.freelanceGateway.emitOrderUpdate(
            order.orderId,
            'order_updated',
            { status: FreelanceOrderStatus.CANCELLED },
          );
          const reason = `Order ${order.orderId} automatically cancelled as payment was not received within the 24-hour window.`;
          return [
            this.notificationService.create({
              recipientId: order.clientId.toString(),
              type: NotificationType.ORDER_UPDATE,
              title: 'Order Cancelled (Payment Timeout)',
              message: reason,
              data: { orderId: order.orderId, status: 'cancelled', link: '/client/orders' },
            }),
            this.notificationService.create({
              recipientId: order.freelancerId.toString(),
              type: NotificationType.ORDER_UPDATE,
              title: 'Order Cancelled (Payment Timeout)',
              message: reason,
              data: { orderId: order.orderId, status: 'cancelled', link: '/seller/orders' },
            }),
          ];
        }),
      );
      this.logger.log(
        `[Scheduler] Expired ${unfundedOrders.length} unfunded orders.`,
      );
    }

    // 3. PENDING_REQUIREMENTS timeout — these orders are already paid (createFromGig / createFromProposal).
    // Must cancel individually via cancelAndRefund so escrow is reversed and Razorpay refund is issued.
    if (legacyExpired.length > 0) {
      const refundResults = await Promise.allSettled(
        legacyExpired.map(async (order: any) => {
          try {
            await this.cancelAndRefund(
              order._id.toString(),
              order.clientId.toString(),
              true,
            );
            this.freelanceGateway.emitOrderUpdate(
              order.orderId,
              'order_updated',
              { status: FreelanceOrderStatus.CANCELLED },
            );
            await Promise.allSettled([
              this.notificationService.create({
                recipientId: order.clientId.toString(),
                type: NotificationType.ORDER_UPDATE,
                title: 'Order Cancelled (Requirements Timeout)',
                message: `Order ${order.orderId} was automatically cancelled as project requirements were not submitted within 24 hours. A full refund has been initiated.`,
              }),
              this.notificationService.create({
                recipientId: order.freelancerId.toString(),
                type: NotificationType.ORDER_UPDATE,
                title: 'Order Cancelled (Requirements Timeout)',
                message: `Order ${order.orderId} was automatically cancelled because the client did not submit requirements within 24 hours.`,
              }),
            ]);
          } catch (err) {
            this.logger.error(
              `[Scheduler] Failed to refund expired PENDING_REQUIREMENTS order ${order.orderId}: ${err.message}`,
            );
          }
        }),
      );
      const succeeded = refundResults.filter(
        (r) => r.status === 'fulfilled',
      ).length;
      this.logger.log(
        `[Scheduler] Cancelled ${succeeded}/${legacyExpired.length} paid-but-expired orders with refunds.`,
      );
    }
  }

  /** ───────────────────────────────── HELPERS ───────────────────────────────── */

  private generateOrderId(): string {
    // 6 cryptographically random bytes → 12-char hex → ~281 trillion combinations
    return `ORD-${randomBytes(6).toString('hex').toUpperCase()}`;
  }

  /** Generates a unique order ID, retrying up to 5 times on collision */
  private async generateUniqueOrderId(): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const id = this.generateOrderId();
      const exists = await this.orderModel.exists({ orderId: id });
      if (!exists) return id;
    }
    throw new Error('Failed to generate a unique order ID after 5 attempts');
  }

  private requireParticipant(
    order: FreelanceOrderDocument,
    userId: string,
  ): void {
    const clientId =
      (order.clientId as any)?._id?.toString() || order.clientId?.toString();
    const freelancerId =
      (order.freelancerId as any)?._id?.toString() ||
      order.freelancerId?.toString();
    if (clientId !== userId && freelancerId !== userId) {
      throw new ForbiddenException('Access denied to this workroom');
    }
  }

  private async getOrderForClient(
    orderIdOrMongoId: string,
    clientId: string,
    session?: any,
  ): Promise<FreelanceOrderDocument> {
    const isObjectId =
      Types.ObjectId.isValid(orderIdOrMongoId) &&
      orderIdOrMongoId.length === 24;
    const query = isObjectId
      ? this.orderModel.findById(orderIdOrMongoId)
      : this.orderModel.findOne({ orderId: orderIdOrMongoId });

    const order = await (session ? query.session(session) : query);
    if (!order) throw new NotFoundException('Order not found');
    if (order.clientId.toString() !== clientId.toString())
      throw new ForbiddenException('Not your order');
    return order;
  }

  private async getOrderForFreelancer(
    orderIdOrMongoId: string,
    freelancerId: string,
    session?: any,
  ): Promise<FreelanceOrderDocument> {
    const isObjectId =
      Types.ObjectId.isValid(orderIdOrMongoId) &&
      orderIdOrMongoId.length === 24;
    const query = isObjectId
      ? this.orderModel.findById(orderIdOrMongoId)
      : this.orderModel.findOne({ orderId: orderIdOrMongoId });

    const order = await (session ? query.session(session) : query);
    if (!order) throw new NotFoundException('Order not found');
    if (order.freelancerId.toString() !== freelancerId.toString())
      throw new ForbiddenException('Not your order');
    return order;
  }

  private validateTransition(
    current: FreelanceOrderStatus,
    next: FreelanceOrderStatus,
  ): void {
    const transitions: Record<FreelanceOrderStatus, FreelanceOrderStatus[]> = {
      [FreelanceOrderStatus.PENDING_SELLER_ACCEPTANCE]: [
        FreelanceOrderStatus.AWAITING_PAYMENT,
        FreelanceOrderStatus.DECLINED,
        FreelanceOrderStatus.CANCELLED,
      ],
      [FreelanceOrderStatus.AWAITING_PAYMENT]: [
        FreelanceOrderStatus.IN_PROGRESS,
        FreelanceOrderStatus.CANCELLED,
      ],
      [FreelanceOrderStatus.DECLINED]: [],
      [FreelanceOrderStatus.PENDING_REQUIREMENTS]: [
        FreelanceOrderStatus.IN_PROGRESS,
        FreelanceOrderStatus.CANCELLED,
      ],
      [FreelanceOrderStatus.IN_PROGRESS]: [
        FreelanceOrderStatus.UNDER_REVIEW,
        FreelanceOrderStatus.CANCELLED,
        FreelanceOrderStatus.DISPUTED,
        FreelanceOrderStatus.AT_RISK,
      ],
      [FreelanceOrderStatus.DELIVERED]: [
        FreelanceOrderStatus.COMPLETED,
        FreelanceOrderStatus.REVISION_REQUESTED,
        FreelanceOrderStatus.DISPUTED,
      ], // kept for legacy data
      [FreelanceOrderStatus.UNDER_REVIEW]: [
        FreelanceOrderStatus.COMPLETED,
        FreelanceOrderStatus.REVISION_REQUESTED,
        FreelanceOrderStatus.DISPUTED,
      ],
      [FreelanceOrderStatus.REVISION_REQUESTED]: [
        FreelanceOrderStatus.UNDER_REVIEW,
        FreelanceOrderStatus.DISPUTED,
      ],
      [FreelanceOrderStatus.AT_RISK]: [
        FreelanceOrderStatus.UNDER_REVIEW,
        FreelanceOrderStatus.CANCELLED,
        FreelanceOrderStatus.DISPUTED,
      ],
      [FreelanceOrderStatus.DISPUTED]: [
        FreelanceOrderStatus.COMPLETED,
        FreelanceOrderStatus.CANCELLED,
      ],

      [FreelanceOrderStatus.COMPLETED]: [], // Terminal state
      [FreelanceOrderStatus.CANCELLED]: [], // Terminal state
    };

    const allowed = transitions[current] || [];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Invalid state transition from ${current} to ${next}`,
      );
    }
  }

  /** Fire-and-forget: create a sidebar activity notification for the recipient */
  private emitFreelanceActivity(params: {
    recipientId: string;
    actorId: string;
    type: string;
    entityId: string;
    content: string;
    metadata?: any;
  }): void {
    this.activityService
      .create({
        userId: params.recipientId,
        actorId: params.actorId,
        type: params.type,
        entityType: 'freelance_order',
        entityId: params.entityId,
        content: params.content,
        metadata: params.metadata ?? {},
        isRead: false,
      } as any)
      .catch((err: any) => {
        this.logger.warn(
          `Failed to emit freelance activity [${params.type}]: ${err?.message}`,
        );
      });
  }

  private async handleOrderCompletion(
    freelancerId: string,
    amount: number,
    session?: any,
    gigId?: any,
  ): Promise<void> {
    const uid = new Types.ObjectId(freelancerId);
    await (this.sellerModel as any).updateOne(
      { userId: uid },
      {
        $inc: { totalEarnings: amount, completedOrders: 1 },
        $set: { 'onboarding.firstOrderCompleted': true },
      },
      { upsert: true, session },
    );

    // Increment orderCount on the gig so sorting by popularity stays accurate
    if (gigId) {
      await (this.gigModel as any).updateOne(
        { _id: new Types.ObjectId(gigId.toString()) },
        { $inc: { orderCount: 1 } },
        { session },
      );
    }

    // Atomic level recalculation using the updated document
    const profile = await this.sellerModel
      .findOne({ userId: uid } as any)
      .session(session)
      .lean();
    if (profile) {
      let level = 'new_seller';
      if (profile.completedOrders >= 50 && profile.avgRating >= 4.7)
        level = 'top_rated';
      else if (profile.completedOrders >= 20 && profile.avgRating >= 4.5)
        level = 'level_2';
      else if (profile.completedOrders >= 10) level = 'level_1';
      await (this.sellerModel as any).updateOne(
        { userId: uid },
        { $set: { level } },
        { session },
      );
    }
  }

  async claimFunds(orderId: string, freelancerId: string) {
    const order = await this.getOrderForFreelancer(orderId, freelancerId);

    if (order.status !== FreelanceOrderStatus.COMPLETED) {
      throw new BadRequestException(
        'Funds can only be claimed after the order is marked completed.',
      );
    }
    if (order.isClaimed) {
      throw new BadRequestException(
        'Earnings for this order have already been claimed.',
      );
    }

    // Require a payout method before releasing funds
    const sellerProfile = await this.sellerModel
      .findOne({ userId: new Types.ObjectId(freelancerId) } as any)
      .select('payoutMethod')
      .lean();
    if (!sellerProfile?.payoutMethod?.method) {
      throw new BadRequestException(
        'Please add a payout method (UPI or bank account) before claiming your earnings. Go to Seller Settings → Payout Method.',
      );
    }

    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      // Atomic update: only proceeds if order is completed AND unclaimed — prevents races
      const o = await this.orderModel.findOneAndUpdate(
        {
          _id: order._id,
          status: FreelanceOrderStatus.COMPLETED,
          isClaimed: false,
        },
        { $set: { isClaimed: true } },
        { session, new: true },
      );

      if (!o) {
        throw new BadRequestException(
          'Earnings already being processed or already claimed.',
        );
      }

      const orderMongoId = o._id.toString();
      const result = await this.ledgerService.clearOrderFunds(
        orderMongoId,
        freelancerId,
        session,
      );

      await this.addActivityLog(
        orderMongoId,
        'payment',
        'Freelancer manually claimed project earnings.',
      );

      await session.commitTransaction();

      // Notify the freelancer their funds are now available
      const sellerNet = Math.round(o.totalAmount / PLATFORM_FEE_MULTIPLIER);
      this.emitFreelanceActivity({
        recipientId: freelancerId,
        actorId: o.clientId.toString(),
        type: 'freelance_payment_released',
        entityId: (o as any)._id.toString(),
        content: `₹${sellerNet.toLocaleString()} is now available in your wallet for "${o.projectTitle}"`,
        metadata: { orderId: o.orderId, amount: sellerNet },
      });

      return result;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  private parseRevisions(revisions: string | undefined): number {
    if (!revisions) return 1;
    const lower = revisions.toLowerCase();
    if (lower.includes('unlimited')) return 999;
    const num = parseInt(revisions, 10);
    return isNaN(num) ? 1 : num;
  }

  async proposeSessionSlots(
    orderId: string,
    freelancerId: string,
    proposedTimes: string[],
    durationMinutes: number,
  ) {
    const order = await this.orderModel.findOne({ orderId });
    if (!order) throw new NotFoundException('Order not found');
    if (order.freelancerId.toString() !== freelancerId)
      throw new ForbiddenException(
        'Only the freelancer can propose session slots',
      );
    order.proposedSessionTimes = proposedTimes;
    order.sessionDurationMinutes = durationMinutes;
    order.sessionStatus = 'proposed';
    await order.save();
    this.notificationService.create({
      recipientId: order.clientId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'Session Times Proposed',
      message: `Your freelancer has proposed session time slots for "${order.projectTitle}"`,
      data: { orderId: order.orderId },
    });
    return order;
  }

  async confirmSessionSlot(
    orderId: string,
    clientId: string,
    selectedTime: string,
  ) {
    const order = await this.orderModel.findOne({ orderId });
    if (!order) throw new NotFoundException('Order not found');
    if (order.clientId.toString() !== clientId)
      throw new ForbiddenException(
        'Only the client can confirm a session slot',
      );
    if (order.sessionStatus !== 'proposed')
      throw new BadRequestException('No session slots have been proposed yet');
    order.scheduledSessionAt = new Date(selectedTime);
    order.sessionStatus = 'scheduled';
    await order.save();
    this.notificationService.create({
      recipientId: order.freelancerId.toString(),
      type: NotificationType.ORDER_UPDATE,
      title: 'Session Confirmed',
      message: `Client confirmed the session for "${order.projectTitle}"`,
      data: { orderId: order.orderId, scheduledAt: selectedTime },
    });
    return order;
  }

  async startSession(orderId: string, freelancerId: string) {
    const order = await this.orderModel.findOne({ orderId });
    if (!order) throw new NotFoundException('Order not found');
    if (order.freelancerId.toString() !== freelancerId)
      throw new ForbiddenException('Only the freelancer can start the session');
    if (order.sessionStatus !== 'scheduled')
      throw new BadRequestException(
        'Session must be scheduled before starting',
      );
    order.sessionStatus = 'in_progress';
    order.sessionStartedAt = new Date();
    await order.save();
    return order;
  }

  async endSession(orderId: string, freelancerId: string) {
    const order = await this.orderModel.findOne({ orderId });
    if (!order) throw new NotFoundException('Order not found');
    if (order.freelancerId.toString() !== freelancerId)
      throw new ForbiddenException('Only the freelancer can end the session');
    if (order.sessionStatus !== 'in_progress')
      throw new BadRequestException('No session is currently in progress');
    order.sessionStatus = 'completed';
    order.sessionEndedAt = new Date();
    await order.save();
    return order;
  }
  async addActivityLog(
    orderId: string,
    type: string,
    text: string,
    user?: string,
    milestoneId?: string,
    session?: ClientSession,
  ) {
    const log = new this.activityLogModel({
      orderId: new Types.ObjectId(orderId),
      type,
      text,
      user,
      milestoneId: milestoneId ? new Types.ObjectId(milestoneId) : undefined,
    });
    return await log.save({ session });
  }

  async saveWorkroomMessage(
    dto: SendMessageDto,
    senderId: string,
    senderName: string,
    role: string,
    session?: ClientSession,
  ) {
    if (!dto.orderId) {
      throw new BadRequestException('Order ID is required to save a workroom message');
    }

    const sanitizedText = this.sanitizeText(dto.text);
    const sanitizedAttachments = (dto.attachments || []).map((att: any) => ({
      name: att.name || 'File',
      url: att.url,
      size: att.size || 'Attachment',
      type: att.type || (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif)$/i.test(att.name || '') ? 'image/png' : 'file')
    }));

    const message = new this.workroomMessageModel({
      orderId: new Types.ObjectId(dto.orderId),
      senderId,
      senderName,
      role,
      text: sanitizedText || '',
      attachments: sanitizedAttachments,
      milestoneId: dto.milestoneId
        ? new Types.ObjectId(dto.milestoneId)
        : undefined,
    });
    const savedMsg = await message.save({ session });

    // Sync message to global Messages collection under the WORKROOM_CHAT conversation
    try {
      if (this.conversationsService && this.messagesService) {
        let conv = await this.conversationsService.findWorkroomConversation(dto.orderId);
        if (!conv) {
          const orderDoc = await this.orderModel.findById(dto.orderId);
          if (orderDoc) {
            conv = await this.conversationsService.create(
              {
                type: ConversationType.WORKROOM_CHAT,
                participantIds: [orderDoc.freelancerId.toString()],
              },
              orderDoc.clientId.toString(),
            );
            await this.conversationsService.setFreelanceOrderId(
              (conv as any)._id.toString(),
              orderDoc._id,
            );
            await this.conversationsService.setFreelanceStatus(
              (conv as any)._id.toString(),
              FreelanceConversationStatus.MOVED_TO_WORKROOM,
            );
          }
        }

        if (conv) {
          const convId = (conv as any)._id.toString();
          await this.messagesService.create(
            {
              conversationId: convId,
              content: sanitizedText || (sanitizedAttachments.length > 0 ? `Shared file: ${sanitizedAttachments[0].name}` : ''),
              type: sanitizedAttachments.length > 0 ? 'file' : 'text',
              attachments: sanitizedAttachments,
            } as any,
            senderId,
          );
        }
      }
    } catch (err: any) {
      this.logger.warn(`[saveWorkroomMessage] Could not sync message to conversation collection: ${err?.message}`);
    }

    return savedMsg;
  }

  private sanitizeText(text?: string): string {
    if (!text) return '';
    return sanitizeHtml(text, {
      allowedTags: [
        'b',
        'i',
        'em',
        'strong',
        'a',
        'p',
        'br',
        'ul',
        'ol',
        'li',
        'code',
        'pre',
      ],
      allowedAttributes: {
        a: ['href', 'target', 'rel'],
      },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
      transformTags: {
        a: sanitizeHtml.simpleTransform('a', {
          target: '_blank',
          rel: 'noopener noreferrer',
        }),
      },
    });
  }
}
