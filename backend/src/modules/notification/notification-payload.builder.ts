export type NotificationType =
  | 'chat'
  | 'order'
  | 'proposal'
  | 'contract'
  | 'payment'
  | 'review'
  | 'dispute'
  | 'general';

export interface FcmPayload {
  notification: { title: string; body: string };
  data: Record<string, string>;
  ttl: number;
}

export const TTL_MAP: Record<NotificationType, number> = {
  chat: 86400, // 1 day
  order: 86400, // 1 day
  proposal: 86400, // 1 day
  contract: 86400, // 1 day
  payment: 86400, // 1 day
  review: 86400, // 1 day
  dispute: 86400, // 1 day
  general: 86400, // 1 day
};

export function buildPayload(
  type: NotificationType,
  params: Record<string, string>,
): FcmPayload {
  const templates: Record<
    NotificationType,
    { title: string; body: string; tag: string }
  > = {
    chat: {
      title: params.senderName || 'New Message',
      body: params.message || '',
      tag: `chat-${params.senderId || 'msg'}`,
    },
    order: {
      title: params.title || 'Order Update',
      body: params.message || '',
      tag: `order-${params.orderId || ''}`,
    },
    proposal: {
      title: params.title || 'Proposal Update',
      body: params.message || '',
      tag: `proposal-${params.proposalId || ''}`,
    },
    contract: {
      title: params.title || 'Contract Update',
      body: params.message || '',
      tag: `contract-${params.contractId || ''}`,
    },
    payment: {
      title: params.title || 'Payment Notification',
      body: params.message || '',
      tag: `payment-${params.paymentId || ''}`,
    },
    review: {
      title: params.title || 'New Review Received',
      body: params.message || '',
      tag: `review-${params.reviewId || ''}`,
    },
    dispute: {
      title: params.title || 'Dispute Update',
      body: params.message || '',
      tag: `dispute-${params.disputeId || ''}`,
    },
    general: {
      title: params.title || 'Notification',
      body: params.message || params.body || '',
      tag: 'general',
    },
  };

  const template = templates[type] || templates.general;

  return {
    notification: { title: template.title, body: template.body },
    data: { type, tag: template.tag, ...params },
    ttl: TTL_MAP[type] || 86400,
  };
}
