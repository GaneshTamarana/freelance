import React from 'react';
import { toast } from 'sonner';

interface NotificationData {
  type: string;
  senderId?: string;
  senderAvatar?: string;
  deepLink?: string;
  [key: string]: string | undefined;
}

export function showInAppToast(payload: any, router: any): void {
  const title = payload.notification?.title || payload.data?.title || 'FreelanceHub';
  const body = payload.notification?.body || payload.data?.body || '';
  const data = (payload.data || {}) as NotificationData;

  let deepLink = data.deepLink;
  if (!deepLink) {
    switch (data.type) {
      case 'chat':
        deepLink = `/dashboard/messages/${data.senderId || data.chatId || ''}`;
        break;
      case 'proposal':
      case 'proposal_received':
      case 'proposal_accepted':
        deepLink = `/seller/proposals`;
        break;
      case 'order':
      case 'order_created':
      case 'milestone_funded':
      case 'milestone_released':
        deepLink = data.orderId ? `/workroom/${data.orderId}` : `/seller/orders`;
        break;
      case 'dispute':
        deepLink = data.orderId ? `/workroom/${data.orderId}` : `/dashboard/notifications`;
        break;
      default:
        deepLink = '/dashboard/notifications';
    }
  }

  toast.custom(
    (t) => (
      <div
        className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0f0f0f] border border-white/10 shadow-lg backdrop-blur-sm max-w-sm w-full cursor-pointer hover:bg-neutral-900 transition-colors"
        onClick={() => {
          toast.dismiss(t);
          if (deepLink) {
            router.push(deepLink);
          }
        }}
      >
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden">
          {data.senderAvatar ? (
            <img src={data.senderAvatar} alt="" className="w-full h-full object-cover" />
          ) : (
            <span>🔔</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{title}</p>
          <p className="text-xs text-white/60 truncate mt-0.5">{body}</p>
        </div>
      </div>
    ),
    {
      duration: 4000,
      position: 'top-right',
      id: data.tag || data.type,
    }
  );
}
