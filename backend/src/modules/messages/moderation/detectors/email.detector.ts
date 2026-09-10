import { Injectable } from '@nestjs/common';
import validator from 'validator';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

@Injectable()
export class EmailDetector implements ModerationDetector {
  readonly name = 'EmailDetector';
  readonly enabled = true;

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
    const matches: string[] = Array.from(normalizedText.match(emailRegex) || []);

    // Also test individual tokens with validator.js for RFC compliance
    const words = normalizedText.split(/\s+/);
    for (const word of words) {
      if (validator.isEmail(word) && !matches.includes(word)) {
        matches.push(word);
      }
    }

    if (matches.length > 0) {
      return {
        matched: true,
        confidence: 0.98,
        action: 'BLOCK',
        reason: 'Sharing email addresses is not allowed before hiring.',
        matchedText: Array.from(new Set(matches)),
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
