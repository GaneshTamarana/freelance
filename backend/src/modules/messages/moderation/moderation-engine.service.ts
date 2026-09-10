import { Injectable, Logger } from '@nestjs/common';
import { TextNormalizerService } from './normalizers/text-normalizer.service.js';
import { ModerationDetector } from './interfaces/moderation-detector.interface.js';
import { EmailDetector } from './detectors/email.detector.js';
import { PhoneDetector } from './detectors/phone.detector.js';
import { UrlDetector } from './detectors/url.detector.js';
import { ContactPlatformDetector } from './detectors/contact-platform.detector.js';
import { PaymentDetector } from './detectors/payment.detector.js';
import { UnicodeBypassDetector } from './detectors/unicode-bypass.detector.js';
import { ModerationContext, ModerationResult } from './interfaces/moderation-result.interface.js';

@Injectable()
export class ModerationEngineService {
  private readonly logger = new Logger(ModerationEngineService.name);
  private readonly normalizer: TextNormalizerService;
  private readonly detectors: ModerationDetector[];

  constructor() {
    this.normalizer = new TextNormalizerService();
    this.detectors = [
      new EmailDetector(),
      new PhoneDetector(),
      new UrlDetector(),
      new ContactPlatformDetector(),
      new PaymentDetector(),
      new UnicodeBypassDetector(),
    ];
  }

  /**
   * Evaluates text through the normalization pipeline and detector chain.
   * Only enforces blocking if moduleScope is 'freelance' and channel is pre-hire ('general_chat').
   */
  async evaluate(text: string, context?: ModerationContext): Promise<ModerationResult> {
    if (!text || text.trim().length === 0) {
      return {
        matched: false,
        confidence: 0,
        action: 'ALLOW',
        reason: '',
        matchedText: [],
        detectorName: 'ModerationEngine',
      };
    }

    // 1. Scope Guard: Enforce moderation on pre-hire channels (active workrooms and main-web DMs are excluded)
    const isWorkroom = context?.conversationType === 'workroom_chat';
    const isMainWebDM = context?.moduleScope === 'main';

    if (isWorkroom || isMainWebDM) {
      return {
        matched: false,
        confidence: 0,
        action: 'ALLOW',
        reason: 'Scope excluded from contact moderation',
        matchedText: [],
        detectorName: 'ModerationEngine',
      };
    }

    // 2. Pre-process text through normalizer
    const { normalized } = this.normalizer.normalize(text);

    let highestWarning: ModerationResult | null = null;

    // 3. Execute detectors pipeline
    for (const detector of this.detectors) {
      if (!detector.enabled) continue;

      try {
        const result = await detector.detect(normalized, context);
        if (result.matched) {
          if (result.action === 'BLOCK') {
            this.logger.warn(
              `[ModerationEngine] BLOCK triggered by ${detector.name}: ${result.reason}`,
            );
            return result; // Fast short-circuit on BLOCK for < 3.5ms performance SLA
          }
          if (result.action === 'WARN' && !highestWarning) {
            highestWarning = result;
          }
        }
      } catch (err) {
        this.logger.error(`[ModerationEngine] Error running ${detector.name}`, err);
      }
    }

    if (highestWarning) {
      return highestWarning;
    }

    return {
      matched: false,
      confidence: 0,
      action: 'ALLOW',
      reason: '',
      matchedText: [],
      detectorName: 'ModerationEngine',
    };
  }
}
