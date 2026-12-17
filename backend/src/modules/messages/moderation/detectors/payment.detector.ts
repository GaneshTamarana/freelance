import { Injectable } from '@nestjs/common';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

@Injectable()
export class PaymentDetector implements ModerationDetector {
  readonly name = 'PaymentDetector';
  readonly enabled = true;

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    const paymentRegex = /\b(pay\s+outside|direct\s+bank|zelle|venmo|usdt|crypto|wire\s+transfer|cashapp|paypal)\b/gi;
    const matches = normalizedText.match(paymentRegex);

    if (matches && matches.length > 0) {
      return {
        matched: true,
        confidence: 0.95,
        action: 'BLOCK',
        reason: 'Off-platform payment arrangements violate FreelanceHub terms of service.',
        matchedText: matches,
        detectorName: this.name,
      };
    }

    return {
      matched: false,
      confidence: 0,
      action: 'ALLOW',
      reason: '',
      matchedText: [],
      detectorName: this.name,
    };
  }
}
