'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Calendar, Info, MessageSquare } from 'lucide-react';
import CountdownTimer from './CountdownTimer';
import { getAvatarUrl } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface AwaitingPaymentCardProps {
  order: any;
}

export default function AwaitingPaymentCard({ order }: AwaitingPaymentCardProps) {
  const router = useRouter();
  const clientName = order.clientId 
    ? (order.clientId.companyName || order.clientId.clientProfile?.companyName || `${order.clientId.firstName || ''} ${order.clientId.lastName || ''}`.trim() || 'Client') 
    : 'Client';
  const clientAvatar = getAvatarUrl(order.clientId?.companyLogo || order.clientId?.clientProfile?.companyLogo || order.clientId?.avatar, order.clientId?._id);
  const title = order.projectTitle || order.gigId?.title || 'Order Awaiting Payment';
  const budget = order.totalAmount || order.totalPrice || 0;
  const deadline = order.deadline || order.deliveryDeadline 
    ? new Date(order.deadline || order.deliveryDeadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : 'TBD';

  const clientInitials = (order.clientId?.companyName || order.clientId?.clientProfile?.companyName)
    ? (order.clientId.companyName || order.clientId.clientProfile.companyName).slice(0, 2).toUpperCase()
    : order.clientId 
      ? `${order.clientId.firstName?.[0] || ''}${order.clientId.lastName?.[0] || ''}`.toUpperCase() || 'C'
      : 'C';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-b from-amber-50/40 via-white to-slate-50/30 dark:from-amber-950/15 dark:via-zinc-950 dark:to-zinc-950/80 rounded-2xl p-5 sm:p-5.5 border border-amber-100/80 dark:border-zinc-800 hover:border-amber-300 dark:hover:border-amber-800/80 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full font-plus-jakarta"
    >
      {/* Top Header: Client Info (Left) + Highlighted Price & Badge (Right) */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (order.clientId?._id) router.push(`/profile/client/${order.clientId._id}?view=client`);
          }}
          className="flex items-center gap-3 cursor-pointer group/profile min-w-0"
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-50 dark:bg-zinc-900 flex items-center justify-center border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
              {(order.clientId?.companyLogo || order.clientId?.clientProfile?.companyLogo || order.clientId?.avatar) ? (
                <img
                  src={clientAvatar}
                  alt={clientName}
                  className="w-full h-full object-cover group-hover/profile:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center text-white text-caption font-extrabold">
                  {clientInitials}
                </div>
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-950 shadow-2xs" />
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-body-sm font-bold text-slate-900 dark:text-white group-hover/profile:text-indigo-600 transition-colors truncate leading-tight">
              {clientName}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                CLIENT
              </span>
              <div className="w-1 h-1 bg-emerald-500 rounded-full" />
            </div>
          </div>
        </div>

        {/* Price & Awaiting Payment Tag */}
        <div className="flex flex-col items-end shrink-0">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            ₹{budget.toLocaleString()}
          </span>
          <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-md text-[10px] font-bold uppercase tracking-wider border border-amber-200/70 dark:border-amber-900/40 mt-1">
            Awaiting Payment
          </span>
        </div>
      </div>

      {/* Project Title */}
      <h3 className="text-body-reg font-extrabold text-slate-900 dark:text-white tracking-tight mb-3 line-clamp-2 leading-snug">
        {title}
      </h3>

      {/* Minimal Visibility Metadata: Expiration & Deadline (Subtle Inline Chips) */}
      <div className="flex flex-wrap items-center gap-y-1.5 gap-x-2 text-caption text-slate-500 dark:text-zinc-400 font-medium mb-3.5">
        {order.paymentExpiresAt && (
          <span className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/40 border border-red-200/70 dark:border-red-900/40 text-red-600 dark:text-red-400 px-2 py-1 rounded-md text-[11px] font-semibold">
            <Clock size={11} className="text-red-500 shrink-0" />
            <CountdownTimer target={order.paymentExpiresAt} prefix="Expires in " className="text-[11px] font-semibold text-red-600 dark:text-red-400" />
          </span>
        )}
        <span className="inline-flex items-center gap-1 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 px-2 py-1 rounded-md text-[11px]">
          <Calendar size={12} className="text-slate-400 dark:text-zinc-500" />
          <span>Due {deadline}</span>
        </span>
      </div>

      {/* Info Notice Note */}
      <div className="flex items-start gap-2 p-2.5 bg-slate-50/70 dark:bg-zinc-900/70 border border-slate-200/60 dark:border-zinc-800 rounded-xl mb-3.5">
        <Info size={13} className="text-indigo-500 shrink-0 mt-0.5" />
        <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 leading-relaxed italic">
          Waiting for client to fund the project. Auto-cancels if not paid in time.
        </p>
      </div>

      {/* Footer Action */}
      <div className="mt-auto pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 rounded-lg border border-indigo-100 dark:border-indigo-900/40">
          <Clock size={11} />
          <span className="text-[10px] font-bold uppercase tracking-wider">PENDING ESCROW</span>
        </div>
        <button 
          type="button"
          className="h-8 bg-slate-50/80 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 px-3.5 rounded-lg text-caption font-bold transition-all duration-200 hover:bg-indigo-600 hover:text-white hover:border-transparent hover:shadow-sm flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <MessageSquare size={13} />
          <span>Message Client</span>
        </button>
      </div>
    </motion.div>
  );
}
