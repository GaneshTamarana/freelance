import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Param,
  Headers,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FreelancePaymentsService } from './freelance-payments.service.js';
import {
  CreateFreelanceCheckoutDto,
  CreateProposalCheckoutDto,
  VerifyFreelancePaymentDto,
} from './dto/freelance-payments.dto.js';

/**
 * Authenticated routes: /freelance/payments/*
 * Webhook route is separated below and has NO auth guard.
 */
@Controller('freelance/payments')
@UseGuards(JwtAuthGuard)
export class FreelancePaymentsController {
  constructor(private readonly service: FreelancePaymentsService) {}

  // Max 10 checkout initiations per minute per user
  @Throttle({ short: { limit: 10, ttl: 60000 } })
  @Post('checkout/gigs')
  createGigCheckout(@Request() req, @Body() dto: CreateFreelanceCheckoutDto) {
    return this.service.initiateGigCheckout(req.user.userId, dto);
  }

  @Throttle({ short: { limit: 10, ttl: 60000 } })
  @Post('checkout/orders/:orderId')
  createOrderCheckout(@Request() req, @Param('orderId') orderId: string) {
    return this.service.initiateOrderCheckout(req.user.userId, orderId);
  }

  @Throttle({ short: { limit: 10, ttl: 60000 } })
  @Post('checkout/proposals')
  createProposalCheckout(
    @Request() req,
    @Body() dto: CreateProposalCheckoutDto,
  ) {
    return this.service.initiateProposalCheckout(req.user.userId, dto);
  }

  // Max 5 payment verifications per minute — prevents webhook replay attacks
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  @Post('verify')
  verifyPayment(@Request() req, @Body() dto: VerifyFreelancePaymentDto) {
    return this.service.verifyAndComplete(req.user.userId, dto);
  }
}

/**
 * Razorpay webhook — NO JWT auth. Razorpay calls this server-to-server.
 * Signature is validated inside the service using RAZORPAY_WEBHOOK_SECRET.
 * Registered separately so @UseGuards(JwtAuthGuard) on the parent does not apply.
 */
@Controller('freelance/payments')
export class FreelanceWebhookController {
  constructor(private readonly service: FreelancePaymentsService) {}

  @Post('webhook/razorpay')
  async razorpayWebhook(
    @Request() req: RawBodyRequest<any>,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    // Fastify exposes the raw buffer on req.rawBody when rawBody:true is set in main.ts
    const rawBody: Buffer =
      req.rawBody ?? Buffer.from(JSON.stringify(req.body));
    return this.service.handleWebhook(rawBody, signature);
  }
}
