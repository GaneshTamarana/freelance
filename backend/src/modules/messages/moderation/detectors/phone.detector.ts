import { Injectable } from '@nestjs/common';
import { findPhoneNumbersInText } from 'libphonenumber-js';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

@Injectable()
export class PhoneDetector implements ModerationDetector {
  readonly name = 'PhoneDetector';
  readonly enabled = true;

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    // 1. Google libphonenumber-js international telecom detection across 240+ countries
    const parsedNumbers = findPhoneNumbersInText(normalizedText);

    // 2. Standard formatted phone number regex
    const phoneRegex = /(\+?\d{1,4}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}|\b\d{8,12}\b/g;
    const matchesRegex = normalizedText.match(phoneRegex);

    // 3. Digits-only check for spaced-out numbers (e.g. "9 8 7 6 5 4 3 2 1")
    const digitsOnly = normalizedText.replace(/\D/g, '');
    const isObfuscatedPhone = digitsOnly.length >= 7 && digitsOnly.length <= 15;

    const matchedStrings = [
      ...parsedNumbers.map((p) => p.number.number),
      ...(matchesRegex || []),
    ];

    if (matchedStrings.length > 0 || isObfuscatedPhone) {
      return {
        matched: true,
        confidence: 0.98,
        action: 'BLOCK',
        reason: 'Sharing phone numbers or direct contact digits is prohibited before hiring.',
        matchedText: matchedStrings.length > 0 ? Array.from(new Set(matchedStrings)) : [digitsOnly],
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
