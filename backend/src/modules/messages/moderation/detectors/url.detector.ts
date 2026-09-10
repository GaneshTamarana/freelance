import { Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

let linkifyIt: any = null;
try {
  const require = createRequire(import.meta.url);
  linkifyIt = require('linkify-it');
} catch (_) {
  linkifyIt = null;
}

@Injectable()
export class UrlDetector implements ModerationDetector {
  readonly name = 'UrlDetector';
  readonly enabled = true;
  private readonly linkify: any;

  constructor() {
    try {
      const createLinkify = linkifyIt?.default || linkifyIt;
      this.linkify = typeof createLinkify === 'function' ? createLinkify() : new createLinkify();
    } catch (_) {
      this.linkify = null;
    }
  }

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    let foundUrls: string[] = [];
    if (this.linkify && typeof this.linkify.match === 'function') {
      const linkifyMatches = this.linkify.match(normalizedText) || [];
      foundUrls = linkifyMatches.map((m: any) => m.url);
    }

    const urlRegex = /https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,10}\b/gi;
    const regexMatches = normalizedText.match(urlRegex) || [];

    const allMatches = Array.from(new Set([...foundUrls, ...regexMatches]));

    if (allMatches.length > 0) {
      return {
        matched: true,
        confidence: 0.95,
        action: 'BLOCK',
        reason: 'Sharing external website links or portfolio domains is prohibited before hiring.',
        matchedText: allMatches,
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
