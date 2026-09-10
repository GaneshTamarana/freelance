import { Module } from '@nestjs/common';
import { TextNormalizerService } from './normalizers/text-normalizer.service.js';
import { EmailDetector } from './detectors/email.detector.js';
import { PhoneDetector } from './detectors/phone.detector.js';
import { UrlDetector } from './detectors/url.detector.js';
import { ContactPlatformDetector } from './detectors/contact-platform.detector.js';
import { PaymentDetector } from './detectors/payment.detector.js';
import { UnicodeBypassDetector } from './detectors/unicode-bypass.detector.js';
import { ModerationEngineService } from './moderation-engine.service.js';

@Module({
  providers: [
    TextNormalizerService,
    EmailDetector,
    PhoneDetector,
    UrlDetector,
    ContactPlatformDetector,
    PaymentDetector,
    UnicodeBypassDetector,
    ModerationEngineService,
  ],
  exports: [ModerationEngineService],
})
export class ModerationModule {}
