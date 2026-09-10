import { Injectable } from '@nestjs/common';
import { ModerationDetector } from '../interfaces/moderation-detector.interface.js';
import { ModerationContext, ModerationResult } from '../interfaces/moderation-result.interface.js';

@Injectable()
export class ContactPlatformDetector implements ModerationDetector {
  readonly name = 'ContactPlatformDetector';
  readonly enabled = true;

  async detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult> {
    const platformKeywordsRegex = /\b(whatsapp|whtsapp|watsapp|whatsap|vatsap|wapp|wa\.me|telegram|telegrm|tele|t\.me|instagram|insta|ig|github|git|linkedin|linkdin|twitter|x\.com|facebook|fb|discord|skype|zoom|meet|calendly)\b/gi;
    const contactPhrasesRegex = /\b(contact\s+me|call\s+me|text\s+me|ping\s+me|reach\s+out|send\s+email|my\s+num|my\s+number|my\s+email|phone\s+num|whatsapp\s+link|whtsapp\s+link|instagram\s+link|github\s+profile|social\s+link|profile\s+link)\b/gi;

    const matchesPlatform = normalizedText.match(platformKeywordsRegex);
    const matchesPhrase = normalizedText.match(contactPhrasesRegex);

    const matches = [...(matchesPlatform || []), ...(matchesPhrase || [])];

    if (matches.length > 0) {
      return {
        matched: true,
        confidence: 0.92,
        action: 'BLOCK',
        reason: 'Sharing off-platform social handles or direct contact requests is restricted before a contract begins.',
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
