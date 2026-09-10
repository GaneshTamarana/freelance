import { Controller, Post, Body, ForbiddenException } from '@nestjs/common';
import { FreelancePaymentsService } from './freelance-payments.service.js';
import { ConfigService } from '@nestjs/config';

/**
 * DEVELOPMENT ONLY: Smoke test for Razorpay Webhook.
 * Allows triggering the webhook logic manually with mock payloads.
 */
@Controller('freelance/payments/smoke-test')
export class FreelanceSmokeTestController {
  constructor(
    private readonly service: FreelancePaymentsService,
    private readonly configService: ConfigService,
  ) {}

  @Post('trigger-webhook')
  async triggerWebhook(@Body() payload: any) {
    // Extra guard even though service has one
    if (this.configService.get('NODE_ENV') === 'production') {
      throw new ForbiddenException('Smoke tests are prohibited in production');
    }

    return this.service.triggerSmokeTestWebhook(payload);
  }
}
