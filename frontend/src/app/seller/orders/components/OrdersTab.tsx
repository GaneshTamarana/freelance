'use client';

import React, { useMemo } from 'react';
import RequestCard from './RequestCard';
import AwaitingPaymentCard from './AwaitingPaymentCard';
import ActiveOrderCard from './ActiveOrderCard';
import CompletedOrderCard from './CompletedOrderCard';
import { OrderCardListSkeleton } from '@/components/skeletons/variants/OrderCardListSkeleton';
import { Info } from 'lucide-react';

interface OrdersTabProps {
  orders: any[];
  isLoading: boolean;
  statusFilter?: string;
}

// Normalize to lowercase for consistent comparison regardless of
// what casing the backend returns (UPPER, lower, Mixed)
const normalize = (status: string): string => status?.toLowerCase() ?? '';

const ACTIVE_STATUSES = [
  'pending_requirements',
  'in_progress',
  'delivered',
  'under_review',
  'revision_requested',
  'at_risk',
  'disputed',
];

export default function OrdersTab({ orders, isLoading, statusFilter = 'all' }: OrdersTabProps) {
  const filteredOrders = useMemo(() => {
    if (statusFilter === 'requests') {
      return orders.filter(o => normalize(o.status) === 'pending_seller_acceptance');
    }
    if (statusFilter === 'awaiting_payment') {
      return orders.filter(o => normalize(o.status) === 'awaiting_payment');
    }
    if (statusFilter === 'active') {
      return orders.filter(o => ACTIVE_STATUSES.includes(normalize(o.status)));
    }
    if (statusFilter === 'completed') {
      return orders.filter(o => normalize(o.status) === 'completed');
    }
    return orders;
  }, [orders, statusFilter]);

  if (isLoading) {
    return <OrderCardListSkeleton count={6} inline={true} />;
  }

  const renderOrderCard = (order: any) => {
    const s = normalize(order.status);
    if (s === 'pending_seller_acceptance') {
      return <RequestCard key={order._id} order={order} />;
    }
    if (s === 'awaiting_payment') {
      return <AwaitingPaymentCard key={order._id} order={order} />;
    }
    if (s === 'completed') {
      return <CompletedOrderCard key={order._id} order={order} />;
    }
    return <ActiveOrderCard key={order._id} order={order} />;
  };

  if (filteredOrders.length === 0) {
    const emptyMessages: Record<string, { title: string; desc: string }> = {
      all: { title: "No orders yet", desc: "When clients hire you or submit order requests, they will appear here." },
      requests: { title: "No pending requests", desc: "New gig requests from clients will appear here." },
      awaiting_payment: { title: "No orders awaiting payment", desc: "Accepted gig orders waiting for client escrow payment will appear here." },
      active: { title: "No active orders", desc: "Funded projects currently in progress will appear here." },
      completed: { title: "No completed orders", desc: "Successfully delivered projects will appear here." }
    };

    const empty = emptyMessages[statusFilter] || emptyMessages.all;

    return (
      <div className="py-16 flex flex-col items-center justify-center text-center bg-white dark:bg-zinc-950 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl px-6 mb-16">
        <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-zinc-900 flex items-center justify-center text-slate-400 dark:text-zinc-500 shadow-2xs mb-3 border border-slate-200/80 dark:border-zinc-800">
          <Info size={22} />
        </div>
        <h3 className="text-body-reg font-bold text-slate-900 dark:text-white mb-1">{empty.title}</h3>
        <p className="text-caption font-medium text-slate-400 dark:text-zinc-500 max-w-sm">{empty.desc}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 pb-16">
      {filteredOrders.map(order => renderOrderCard(order))}
    </div>
  );
}
