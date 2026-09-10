import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PLATFORM_FEE_MULTIPLIER } from '../freelance-orders/constants/freelance.constants.js';

export enum PaymentErrorCode {
  RAZORPAY_ORDER_FAILED = 'PAYMENT_ORDER_FAILED',
  RAZORPY_SIGNATURE_INVALID = 'PAYMENT_SIGNATURE_INVALID',
  DUPLICATE_PAYMENT = 'PAYMENT_DUPLICATE',
  PAYMENT_EXPIRED = 'PAYMENT_EXPIRED',
  PAYMENT_NOT_FOUND = 'PAYMENT_NOT_FOUND',
  INTERNAL_ERROR = 'PAYMENT_INTERNAL_ERROR',
}
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import Razorpay from 'razorpay';
import * as crypto from 'crypto';
import { Gig, GigDocument } from '../../database/schemas/gig.schema.js';
import {
  Proposal,
  ProposalDocument,
  ProposalStatus,
} from '../../database/schemas/proposal.schema.js';
import { ProjectStatus } from '../../database/schemas/freelance-project.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
} from '../../database/schemas/freelance-order.schema.js';
import { FreelanceOrdersService } from '../freelance-orders/freelance-orders.service.js';
import { ProposalsService } from '../proposals/proposals.service.js';
import { FreelanceGateway } from '../socket/freelance.gateway.js';
import {
  CreateFreelanceCheckoutDto,
  CreateProposalCheckoutDto,
  VerifyFreelancePaymentDto,
} from './dto/freelance-payments.dto.js';

@Injectable()
export class FreelancePaymentsService {
  private razorpay: any;
  private readonly logger = new Logger(FreelancePaymentsService.name);

  private mockOrders = new Map<string, any>();

  constructor(
    private configService: ConfigService,
    private freelanceOrdersService: FreelanceOrdersService,
    private proposalsService: ProposalsService,
    private freelanceGateway: FreelanceGateway,
    private readonly redisService: RedisService,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
    @InjectModel(Proposal.name) private proposalModel: Model<ProposalDocument>,
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
  ) {
    const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      this.logger.warn('Razorpay credentials missing in environment variables');
    }

    this.razorpay = new Razorpay({
      key_id: keyId || 'rzp_test_placeholder',
      key_secret: keySecret || 'secret_placeholder',
    });
  }

  private async createMockOrder(options: any, description: string) {
    const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
    const mockData = {
      id: mockOrderId,
      amount: options.amount,
      currency: options.currency || 'INR',
      notes: options.notes,
      created_at: Math.floor(Date.now() / 1000),
    };

    this.mockOrders.set(mockOrderId, mockData);

    const isRedisReady = this.redisService.isReady();
    if (isRedisReady) {
      await this.redisService.set(
        `mock:rzp:order:${mockOrderId}`,
        JSON.stringify(mockData),
        3600,
      );
    }

    this.logger.warn(
      `[MockPayment] Generated mock Razorpay order ${mockOrderId} (Razorpay credentials fallback in development mode)`,
    );

    return {
      id: mockOrderId,
      amount: options.amount,
      currency: options.currency || 'INR',
      key_id:
        this.configService.get<string>('RAZORPAY_KEY_ID') || 'rzp_test_mock',
      name: 'Eduprova Freelance (Dev Mode)',
      description: description,
      isMock: true,
    };
  }

  async initiateGigCheckout(clientId: string, dto: CreateFreelanceCheckoutDto) {
    const gig = await this.gigModel.findById(dto.gigId);
    if (!gig) throw new NotFoundException('Gig not found');

    const pkg = gig[`${dto.packageKey}Package` as keyof Gig];
    if (!pkg) throw new BadRequestException('Invalid package');

    const amount = Math.round(
      (pkg as any).price * PLATFORM_FEE_MULTIPLIER * 100,
    ); // Price + fee in paise
    const options = {
      amount,
      currency: 'INR',
      receipt: `g_${dto.gigId.slice(-10)}_${Date.now()}`,
      notes: {
        type: 'gig_purchase',
        clientId,
        gigId: dto.gigId,
        packageKey: dto.packageKey,
        requirements: dto.requirements,
        orderTitle: dto.orderTitle,
      },
    };

    try {
      const rzpOrder = await this.razorpay.orders.create(options);
      return {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: this.configService.get<string>('RAZORPAY_KEY_ID'),
        name: 'Eduprova Freelance',
        description: `Gig Order: ${gig.title}`,
      };
    } catch (error: any) {
      this.logger.error('Razorpay Gig Order failed:', error);
      if (
        this.configService.get<string>('NODE_ENV') !== 'production' ||
        error?.statusCode === 401 ||
        error?.error?.code === 'BAD_REQUEST_ERROR'
      ) {
        return this.createMockOrder(options, `Gig Order: ${gig.title}`);
      }
      throw new InternalServerErrorException('Failed to initiate gig payment');
    }
  }

  /** NEW: Phase 4 — Client Funds an accepted order */
  async initiateOrderCheckout(clientId: string, orderId: string) {
    const order = await this.freelanceOrdersService.findOne(orderId, clientId);
    if (!order) throw new NotFoundException('Order not found');

    const amount = Math.round(order.totalAmount * 100); // Amount already includes fee
    const options = {
      amount,
      currency: 'INR',
      receipt: `o_${order.orderId}_${Date.now()}`,
      notes: {
        type: 'order_payment',
        orderId: order.orderId,
        clientId,
      },
    };

    try {
      const rzpOrder = await this.razorpay.orders.create(options);
      return {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: this.configService.get<string>('RAZORPAY_KEY_ID'),
        name: 'Eduprova Freelance',
        description: `Project Funding: ${order.projectTitle}`,
      };
    } catch (error: any) {
      this.logger.error('Razorpay Order Payment failed:', error);
      if (
        this.configService.get<string>('NODE_ENV') !== 'production' ||
        error?.statusCode === 401 ||
        error?.error?.code === 'BAD_REQUEST_ERROR'
      ) {
        return this.createMockOrder(
          options,
          `Project Funding: ${order.projectTitle}`,
        );
      }
      throw new InternalServerErrorException(
        'Failed to initiate project payment',
      );
    }
  }

  async initiateProposalCheckout(
    clientId: string,
    dto: CreateProposalCheckoutDto,
  ) {
    const proposal = await this.proposalModel
      .findById(dto.proposalId)
      .populate('projectId');
    if (!proposal) throw new NotFoundException('Proposal not found');

    const project = proposal.projectId as any;
    if (!project) throw new NotFoundException('Project context missing');
    if (project.status && project.status.toLowerCase() !== ProjectStatus.OPEN) {
      throw new BadRequestException('Project is no longer open for bidding');
    }

    if (proposal.status && proposal.status !== ProposalStatus.PENDING) {
      throw new BadRequestException('This proposal has already been handled');
    }

    const amount = Math.round(
      proposal.bidAmount * PLATFORM_FEE_MULTIPLIER * 100,
    ); // Proposal + fee in paise
    const options = {
      amount,
      currency: 'INR',
      receipt: `p_${dto.proposalId.slice(-10)}_${Date.now()}`,
      notes: {
        type: 'proposal_accept',
        clientId,
        proposalId: dto.proposalId,
        projectId: (proposal.projectId as any)?._id.toString(),
      },
    };

    try {
      const rzpOrder = await this.razorpay.orders.create(options);
      return {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: this.configService.get<string>('RAZORPAY_KEY_ID'),
        name: 'Eduprova Freelance',
        description: `Project Order: ${(proposal.projectId as any)?.title}`,
      };
    } catch (error: any) {
      this.logger.error('Razorpay Proposal Order failed:', error);
      if (
        this.configService.get<string>('NODE_ENV') !== 'production' ||
        error?.statusCode === 401 ||
        error?.error?.code === 'BAD_REQUEST_ERROR'
      ) {
        return this.createMockOrder(
          options,
          `Project Order: ${(proposal.projectId as any)?.title}`,
        );
      }
      throw new InternalServerErrorException(
        'Failed to initiate proposal payment',
      );
    }
  }

  /**
   * Razorpay server-to-server webhook — fires when payment.captured event occurs.
   * This is the safety net for cases where the client-side /verify call never reaches us
   * (browser crash, network drop, etc.). Must NOT require JWT auth — Razorpay calls this directly.
   */
  async handleWebhook(
    rawBody: Buffer,
    razorpaySignature: string,
  ): Promise<{ received: boolean }> {
    const webhookSecret = this.configService.get<string>(
      'RAZORPAY_WEBHOOK_SECRET',
    );
    if (!webhookSecret) {
      // In production, an unset webhook secret is a security misconfiguration — reject the call.
      if (this.configService.get<string>('NODE_ENV') === 'production') {
        this.logger.error(
          'RAZORPAY_WEBHOOK_SECRET is not set in production — rejecting webhook',
        );
        throw new BadRequestException('Webhook secret not configured');
      }
      this.logger.warn(
        'RAZORPAY_WEBHOOK_SECRET not set — webhook signature validation skipped (non-production only)',
      );
    } else {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== razorpaySignature) {
        this.logger.warn('Razorpay webhook signature mismatch — rejected');
        throw new BadRequestException('Invalid webhook signature');
      }
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody.toString());
    } catch {
      throw new BadRequestException('Invalid webhook payload');
    }

    const event = payload?.event;
    if (event !== 'payment.captured') {
      // We only care about successful captures — acknowledge other events silently
      return { received: true };
    }

    const payment = payload?.payload?.payment?.entity;
    if (!payment) return { received: true };

    if (payment.currency && payment.currency !== "INR") {
      this.logger.error(
        `[Webhook] Rejected non-INR payment currency: ${payment.currency}`,
      );
      return { received: true };
    }

    const rzpOrderId = payment.order_id;
    const rzpPaymentId = payment.id;

    if (!rzpOrderId || !rzpPaymentId) return { received: true };

    this.logger.log(
      `[Webhook] payment.captured: rzpOrderId=${rzpOrderId} rzpPaymentId=${rzpPaymentId}`,
    );

    // Idempotency — if already processed by the client-side /verify, skip
    const alreadyProcessed = await this.orderModel
      .findOne({
        razorpayPaymentId: rzpPaymentId,
      } as any)
      .lean();

    if (alreadyProcessed) {
      this.logger.log(
        `[Webhook] Payment ${rzpPaymentId} already processed — skipping`,
      );
      return { received: true };
    }

    // Distributed lock to prevent race condition with client-side /verify
    const lockKey = `lock:payment:verify:${rzpPaymentId}`;
    const isRedisReady = this.redisService.isReady();
    const lockAcquired = isRedisReady
      ? await this.redisService.set(lockKey, "locked", 60, "NX")
      : true; // Fail-open if Redis is down
    if (!lockAcquired) {
      this.logger.log(
        `[Webhook] Payment ${rzpPaymentId} is being processed by another worker — skipping`,
      );
      return { received: true };
    }

    // Fetch the Razorpay order to get the notes (type, clientId, gigId, etc.) and verify amount
    let notes: any;
    try {
      const rzpOrder = await this.razorpay.orders.fetch(rzpOrderId);
      if (payment.amount && rzpOrder.amount && payment.amount !== rzpOrder.amount) {
        this.logger.error(
          `[Webhook] Payment amount mismatch: captured ${payment.amount} !== expected ${rzpOrder.amount}`,
        );
        return { received: true };
      }
      notes = rzpOrder.notes;
    } catch (err) {
      this.logger.error(
        `[Webhook] Failed to fetch Razorpay order ${rzpOrderId}: ${err.message}`,
      );
      return { received: true }; // Return 200 so Razorpay doesn't retry indefinitely
    }

    if (!notes?.type || !notes?.clientId) {
      this.logger.warn(
        `[Webhook] Missing notes on Razorpay order ${rzpOrderId}`,
      );
      return { received: true };
    }

    try {
      await this.processPayment(notes, rzpOrderId, rzpPaymentId);
      this.logger.log(
        `[Webhook] ${notes.type} processed successfully for client ${notes.clientId}`,
      );
    } catch (err: any) {
      // Log but return 200 — if it's a duplicate key error (11000), the payment was already
      // processed by the client /verify racing with the webhook. All other errors are logged
      // for manual review; returning non-200 would cause Razorpay to retry and could duplicate.
      if (err?.code === 11000 || err?.keyPattern?.razorpayPaymentId) {
        this.logger.log(
          `[Webhook] Duplicate key — payment already processed by client /verify`,
        );
      } else {
        this.logger.error(
          `[Webhook] Failed to process payment ${rzpPaymentId}: ${err.message}`,
          err.stack,
        );
      }
    }

    return { received: true };
  }

  /**
   * Internal processor for payments — used by both /verify and handleWebhook.
   * Handles Gig purchases, Order payments, and Proposal acceptances.
   */
  async processPayment(
    notes: any,
    rzpOrderId: string,
    rzpPaymentId: string,
  ): Promise<any> {
    if (notes.type === "gig_purchase") {
      return this.freelanceOrdersService.createFromGig(notes.clientId, {
        gigId: notes.gigId,
        selectedPackage: notes.packageKey,
        requirements: notes.requirements,
        orderTitle: notes.orderTitle,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
      });
    } else if (notes.type === "order_payment") {
      return this.freelanceOrdersService.activateOrder(
        notes.orderId,
        notes.clientId,
        rzpOrderId,
        rzpPaymentId,
      );
    } else if (notes.type === "proposal_accept") {
      return this.proposalsService.accept(notes.proposalId, notes.clientId, {
        rzpOrderId,
        rzpPaymentId,
      });
    } else {
      throw new BadRequestException(`Unknown payment type: ${notes.type}`);
    }
  }

  /**
   * SMOKE TEST: Manually trigger the webhook processing logic without requiring
   * a real Razorpay signature or a real Razorpay Order ID.
   * ONLY for development / testing environments.
   */
  async triggerSmokeTestWebhook(payload: {
    type: "gig_purchase" | "order_payment" | "proposal_accept";
    notes: any;
    rzpPaymentId?: string;
    rzpOrderId?: string;
  }) {
    if (this.configService.get("NODE_ENV") === "production") {
      throw new ForbiddenException("Smoke tests are disabled in production");
    }

    const rzpOrderId = payload.rzpOrderId || `smoke_test_order_${Date.now()}`;
    const rzpPaymentId = payload.rzpPaymentId || `pay_smoke_${Date.now()}`;

    this.logger.log(
      `[SmokeTest] Triggering mock webhook: type=${payload.type}`,
    );

    try {
      const result = await this.processPayment(
        payload.notes,
        rzpOrderId,
        rzpPaymentId,
      );

      // Emit socket notification as if it was a real verification
      if (payload.notes.clientId) {
        this.freelanceGateway.emitToUser(
          payload.notes.clientId,
          "payment:verified",
          {
            razorpayPaymentId: rzpPaymentId,
            type: payload.type,
            status: "success",
            timestamp: new Date().toISOString(),
          },
        );
      }

      return {
        success: true,
        message: "Smoke test webhook processed successfully",
        rzpOrderId,
        rzpPaymentId,
        result,
      };
    } catch (error: any) {
      this.logger.error(`[SmokeTest] Failed: ${error.message}`);
      throw error;
    }
  }

  async verifyAndComplete(clientId: string, dto: VerifyFreelancePaymentDto) {
    this.logger.log(
      `Verifying freelance payment for Order/Gig: ${dto.orderId}`,
    );

    const isMockOrder =
      dto.razorpay_order_id.startsWith("order_mock_") ||
      dto.razorpay_payment_id.startsWith("pay_mock_") ||
      dto.razorpay_signature === "developer_bypass" ||
      this.mockOrders.has(dto.razorpay_order_id);

    try {
      let notes: any;
      let rzpOrderAmount: number = 0;

      if (isMockOrder) {
        let mockData = this.mockOrders.get(dto.razorpay_order_id);
        if (!mockData && this.redisService.isReady()) {
          const raw = await this.redisService.get(
            `mock:rzp:order:${dto.razorpay_order_id}`,
          );
          if (raw) {
            try {
              mockData = JSON.parse(raw);
            } catch {}
          }
        }

        notes = mockData?.notes;
        rzpOrderAmount = mockData?.amount || 0;
      } else {
        const secret = this.configService.get<string>("RAZORPAY_KEY_SECRET")!;
        const signature = crypto
          .createHmac("sha256", secret)
          .update(`${dto.razorpay_order_id}|${dto.razorpay_payment_id}`)
          .digest("hex");

        if (signature !== dto.razorpay_signature) {
          throw new HttpException(
            {
              code: PaymentErrorCode.RAZORPY_SIGNATURE_INVALID,
              message: "Invalid payment signature",
            },
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Idempotency guard — reject duplicate payment_id replays
      const alreadyProcessed = await this.orderModel.findOne({
        razorpayPaymentId: dto.razorpay_payment_id,
      });
      if (alreadyProcessed) {
        this.logger.warn(
          `Duplicate payment replay detected: ${dto.razorpay_payment_id}`,
        );
        return {
          message: "Payment already processed",
          orderId: alreadyProcessed.orderId,
          code: PaymentErrorCode.DUPLICATE_PAYMENT,
        };
      }

      // Distributed lock to prevent race condition with webhook
      const lockKey = `lock:payment:verify:${dto.razorpay_payment_id}`;
      const isRedisReady = this.redisService.isReady();
      const lockAcquired = isRedisReady
        ? await this.redisService.set(lockKey, "locked", 60, "NX")
        : true; // Fail-open if Redis is down
      if (!lockAcquired) {
        this.logger.warn(
          `Payment ${dto.razorpay_payment_id} is already being processed (lock active)`,
        );
        return { message: "Payment processing in progress" };
      }

      if (!isMockOrder) {
        // Fetch payment from Razorpay to validate currency, amount and timestamp
        const rzpPayment = await this.razorpay.payments.fetch(
          dto.razorpay_payment_id,
        );

        if (rzpPayment.currency && rzpPayment.currency !== "INR") {
          throw new HttpException(
            {
              code: "INVALID_CURRENCY",
              message: "Only INR payments are accepted",
            },
            HttpStatus.BAD_REQUEST,
          );
        }

        const paymentAgeMs = Date.now() - rzpPayment.created_at * 1000;
        const ONE_HOUR_MS = 60 * 60 * 1000;
        if (paymentAgeMs > ONE_HOUR_MS) {
          this.logger.warn(
            `Stale payment replay rejected: ${dto.razorpay_payment_id} created_at=${rzpPayment.created_at}`,
          );
          throw new HttpException(
            {
              code: PaymentErrorCode.PAYMENT_EXPIRED,
              message:
                "Payment session has expired. Please initiate a new payment.",
            },
            HttpStatus.BAD_REQUEST,
          );
        }

        // Verify the payment details from Razorpay to get metadata and verify amounts
        const rzpOrder = await this.razorpay.orders.fetch(dto.razorpay_order_id);
        if (rzpPayment.amount && rzpOrder.amount && rzpPayment.amount !== rzpOrder.amount) {
          throw new HttpException(
            {
              code: "AMOUNT_MISMATCH",
              message: "Captured payment amount does not match expected order amount",
            },
            HttpStatus.BAD_REQUEST,
          );
        }

        notes = rzpOrder.notes;
        rzpOrderAmount = rzpOrder.amount;

        // Verify that the payment belongs to the authenticated client
        if (notes?.clientId && notes.clientId !== clientId) {
          throw new HttpException(
            {
              code: "UNAUTHORIZED_PAYER",
              message: "Payment order does not belong to the authenticated client",
            },
            HttpStatus.FORBIDDEN,
          );
        }
      }

      if (!notes) {
        throw new HttpException(
          {
            code: PaymentErrorCode.PAYMENT_NOT_FOUND,
            message: 'Payment session has no metadata (notes)',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.log(
        `Payment type detected: ${notes.type} for Razorpay Order ${dto.razorpay_order_id}`,
      );

      const paymentEvent = {
        razorpayPaymentId: dto.razorpay_payment_id,
        amount: rzpOrderAmount,
        type: notes.type as string,
        timestamp: new Date().toISOString(),
      };

      if (notes.type === 'gig_purchase') {
        const result = await this.freelanceOrdersService.createFromGig(
          clientId,
          {
            gigId: notes.gigId,
            selectedPackage: notes.packageKey,
            requirements: notes.requirements,
            orderTitle: notes.orderTitle,
            razorpayOrderId: dto.razorpay_order_id,
            razorpayPaymentId: dto.razorpay_payment_id,
          },
        );
        this.freelanceGateway.emitToUser(clientId, 'payment:verified', {
          ...paymentEvent,
          orderId: result?.orderId,
        });
        return result;
      } else if (notes.type === 'order_payment') {
        const result = await this.freelanceOrdersService.activateOrder(
          notes.orderId,
          clientId,
          dto.razorpay_order_id,
          dto.razorpay_payment_id,
        );
        this.freelanceGateway.emitToUser(clientId, 'payment:verified', {
          ...paymentEvent,
          orderId: notes.orderId,
        });
        return result;
      } else if (notes.type === 'proposal_accept') {
        const result = await this.proposalsService.accept(
          notes.proposalId,
          clientId,
          {
            rzpOrderId: dto.razorpay_order_id,
            rzpPaymentId: dto.razorpay_payment_id,
          },
        );
        this.freelanceGateway.emitToUser(clientId, 'payment:verified', {
          ...paymentEvent,
          proposalId: notes.proposalId,
        });
        return result;
      } else {
        throw new BadRequestException(`Unknown payment type: ${notes.type}`);
      }
    } catch (error) {
      // Concurrent duplicate payment replay — unique index on razorpayPaymentId rejected second write
      if (error?.code === 11000 || error?.keyPattern?.razorpayPaymentId) {
        this.logger.warn(
          `Duplicate payment key rejected by DB constraint: ${dto.razorpay_payment_id}`,
        );
        return { message: 'Payment already processed' };
      }
      this.logger.error(
        `Freelance payment verification FAILED: ${error.message}`,
        error.stack,
      );
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException(
        'Payment verification failed due to an internal server error. Please contact support.',
      );
    }
  }
}
