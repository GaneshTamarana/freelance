import React from 'react';
import { Video, Image as ImageIcon, Mic, FileText } from 'lucide-react';

export interface Message {
  _id?: string;
  content?: string;
  type?: string;
  attachments?: any[];
  isEncrypted?: boolean;
  isDecrypted?: boolean;
  initializationVector?: string;
  iv?: string;
  createdAt?: string;
  senderId?: any;
}

/**
 * Shared utility to format the last message preview for conversation and chat lists.
 * This should run on already-decrypted message content.
 */
export function formatLastMessagePreview(
  message: Message | undefined,
  fallbackText: string = "No messages yet"
): { text: string; icon?: React.ReactNode } {
  if (!message) {
    return { text: fallbackText };
  }

  // Helper to safely parse JSON
  const tryParseJson = (str: string) => {
    try {
      const parsed = JSON.parse(str);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    } catch {}
    return null;
  };

  let text = message.content || "";
  let icon: React.ReactNode | undefined = undefined;

  // Handle attachments
  if (!text && message.attachments && message.attachments.length > 0) {
    const firstAttachment = message.attachments[0];
    const attType = typeof firstAttachment === 'object' ? firstAttachment.type : 'file';

    if (attType === 'video') {
      text = "Video";
      icon = <Video size={13} className="shrink-0" />;
    } else if (attType === 'image') {
      text = "Image";
      icon = <ImageIcon size={13} className="shrink-0" />;
    } else if (attType === 'audio' || message.type === 'voice') {
      text = "Audio";
      icon = <Mic size={13} className="shrink-0" />;
    } else {
      text = "File";
      icon = <FileText size={13} className="shrink-0" />;
    }
  }

  // Handle structured/JSON payloads
  const parsedPayload = text ? tryParseJson(text) : null;

  if (parsedPayload) {
    // Generic fallback for any structured/JSON content (e.g. unrecognized formats)
    text = "Sent a message";
  }

  return { text, icon };
}
