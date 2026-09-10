import { Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

const require = createRequire(import.meta.url);
const confusables = require('unicode-confusables');

@Injectable()
export class UnicodeBypassDetector implements ModerationDetector {
  readonly name = 'UnicodeBypassDetector';
  readonly enabled = true;

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    let isConfusable = false;
    try {
      const confObj = confusables?.default || confusables;
      if (confObj && typeof confObj.isConfusable === 'function') {
        isConfusable = confObj.isConfusable(normalizedText);
      }
    } catch (_) {}

    const circledUnicodeRegex = /[\u24B6-\u24E9\uFF01-\uFF5E]/g;
    const matches = normalizedText.match(circledUnicodeRegex);

    if (isConfusable || (matches && matches.length >= 3)) {
      return {
        matched: true,
        confidence: 0.9,
        action: 'WARN',
        reason: 'Obfuscated text font or confusable character patterns detected.',
        matchedText: matches || [normalizedText],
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
