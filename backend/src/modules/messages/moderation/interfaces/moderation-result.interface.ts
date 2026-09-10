export type ModerationAction = 'ALLOW' | 'WARN' | 'BLOCK' | 'FLAG';

export interface ModerationResult {
  matched: boolean;
  confidence: number; // 0.0 to 1.0
  action: ModerationAction;
  reason: string;
  matchedText: string[];
  detectorName: string;
}

export interface ModerationContext {
  conversationId?: string;
  senderId?: string;
  recipientId?: string;
  moduleScope?: 'main' | 'freelance';
  conversationType?: string;
  recentMessages?: string[];
}
