import { Injectable } from '@nestjs/common';
import { WorkroomMessageDocument } from '../../../database/schemas/workroom-message.schema.js';
import { WorkroomActivityDocument } from '../../../database/schemas/workroom-activity.schema.js';

export interface TimelineItem {
  id: string;
  type: 'message' | 'activity';
  itemType: string;
  actor: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
  content?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

@Injectable()
export class TimelineMapper {
  toTimeline(
    messages: WorkroomMessageDocument[],
    activities: WorkroomActivityDocument[],
  ): TimelineItem[] {
    const items: TimelineItem[] = [];

    // Map messages
    messages.forEach((msg) => {
      const sender = msg.senderId as any;
      const senderName = sender
        ? `${sender.firstName || ''} ${sender.lastName || ''}`.trim() || sender.username
        : 'User';

      items.push({
        id: msg._id.toString(),
        type: 'message',
        itemType: msg.type,
        actor: sender
          ? {
              id: sender._id.toString(),
              name: senderName,
              avatar: sender.avatar,
            }
          : null,
        content: msg.content,
        timestamp: (msg as any).createdAt || new Date(),
      });
    });

    // Map activities
    activities.forEach((act) => {
      const actor = act.actorId as any;
      const actorName = actor
        ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() || actor.username
        : 'User';

      items.push({
        id: act._id.toString(),
        type: 'activity',
        itemType: act.type,
        actor: actor
          ? {
              id: actor._id.toString(),
              name: actorName,
              avatar: actor.avatar,
            }
          : null,
        metadata: act.metadata,
        timestamp: (act as any).createdAt || new Date(),
      });
    });

    // Sort chronologically ascending
    return items.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }
}
