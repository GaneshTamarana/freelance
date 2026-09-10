import { ModerationContext, ModerationResult } from './moderation-result.interface.js';

export interface ModerationDetector {
  readonly name: string;
  readonly enabled: boolean;
  detect(normalizedText: string, context?: ModerationContext): Promise<ModerationResult>;
}
