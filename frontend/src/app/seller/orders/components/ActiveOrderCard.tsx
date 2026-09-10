'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, ArrowRight, FileText, Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getAvatarUrl } from '@/lib/utils';

interface ActiveOrderCardProps {
  order: any;
  isMuted?: boolean;
}

export default function ActiveOrderCard({ order, isMuted = false }: ActiveOrderCardProps) {
  const router = useRouter();

  const title = order.projectTitle || order.gigId?.title || order.projectId?.title || "Active Project";
  const clientName = order.clientId
    ? (order.clientId.companyName || order.clientId.clientProfile?.companyName || `${order.clientId.firstName || ''} ${order.clientId.lastName || ''}`.trim() || "Client")
    : "Client";
  const budget = order.totalAmount || order.totalPrice || 0;
  const deadline = order.deadline || order.deliveryDeadline
    ? new Date(order.deadline || order.deliveryDeadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : "N/A";

  const progress = order.milestones && order.milestones.length > 0
    ? Math.round((order.milestones.filter((m: any) => m.status === 'completed' || m.status === 'released').length / order.milestones.length) * 100)
    : (order.status === 'delivered' ? 100 : order.status === 'under_review' ? 90 : 0);

  const status = order.status ? order.status.toLowerCase() : 'in_progress';

  // Custom status badge style mapping
  let statusBadgeStyle = 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-900/40';
  let statusLabel = 'IN PROGRESS';

  if (status === 'at_risk') {
    statusBadgeStyle = 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200/60 dark:border-red-900/40';
    statusLabel = 'AT RISK';
  } else if (status === 'under_review') {
    statusBadgeStyle = 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 border border-purple-200/60 dark:border-purple-900/40';
    statusLabel = 'UNDER REVIEW';
  } else if (status === 'revision_requested') {
    statusBadgeStyle = 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/40';
    statusLabel = 'REVISION REQUESTED';
  } else if (status === 'disputed') {
    statusBadgeStyle = 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200/60 dark:border-red-900/40';
    statusLabel = 'DISPUTED';
  }

  const docsCount = order.attachments?.length || 0;
  const messagesCount = order.unreadCount || 0;

  const clientInitials = (order.clientId?.companyName || order.clientId?.clientProfile?.companyName)
    ? (order.clientId.companyName || order.clientId.clientProfile.companyName).slice(0, 2).toUpperCase()
    : order.clientId
      ? `${order.clientId.firstName?.[0] || ''}${order.clientId.lastName?.[0] || ''}`.toUpperCase() || 'C'
      : 'C';

  const clientAvatar = order.clientId?.companyLogo || order.clientId?.clientProfile?.companyLogo || order.clientId?.avatar;

  const handleRowClick = () => {
    router.push(`/workroom/${order._id}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={handleRowClick}
      className={`group relative bg-gradient-to-b from-slate-50/70 via-white to-slate-50/30 dark:from-zinc-900/60 dark:via-zinc-950 dark:to-zinc-950/80 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800/80 rounded-2xl p-5 sm:p-5.5 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full shadow-2xs hover:shadow-md font-plus-jakarta ${isMuted ? 'opacity-70 grayscale-[0.5] hover:opacity-100 hover:grayscale-0' : ''
        }`}
    >
      {/* Top Header Row: Client Info (Left) + Refined Price & Status (Right) */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (order.clientId?._id) router.push(`/profile/client/${order.clientId._id}?view=client`);
          }}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer group/client"
        >
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-50 dark:bg-zinc-900 flex items-center justify-center border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
              {clientAvatar ? (
                <img
                  src={getAvatarUrl(clientAvatar)}
                  alt={clientName}
                  className="w-full h-full object-cover group-hover/client:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-caption font-bold">
                  {clientInitials}
                </div>
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-950 shadow-2xs" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 truncate leading-tight group-hover/client:text-indigo-600 transition-colors">
              {clientName}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                CLIENT
              </span>
            </div>
          </div>
        </div>

        {/* Refined Price */}
        <div className="flex flex-col items-end shrink-0">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            ₹{budget.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Project Title */}
      <h3 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 truncate tracking-tight mb-3 leading-snug">
        {title}
      </h3>

      {/* Progress Bar */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          <span>Milestone Progress</span>
          <span className="font-bold text-slate-700 dark:text-zinc-200">{progress}%</span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Minimal Visibility Metadata: Due Date */}
      <div className="flex flex-wrap items-center gap-1.5 text-caption text-slate-500 dark:text-zinc-400 font-medium mb-3.5">
        <span className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800/80 px-2.5 py-1 rounded-md text-[11px]">
          <Calendar size={12} className="text-slate-400 dark:text-zinc-500" />
          <span>Due {deadline}</span>
        </span>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800/80 mt-auto">
        {/* Status Badge in Bottom-Left Corner */}
        <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${statusBadgeStyle}`}>
          {statusLabel}
        </span>

        {/* Enter Room Button */}
        <button
          type="button"
          onClick={handleRowClick}
          className="h-8 px-4 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 font-bold text-caption flex items-center gap-1.5 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 hover:text-white hover:border-transparent hover:shadow-sm active:scale-95 cursor-pointer"
        >
          <span>Enter Room</span>
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.div>
  );
}
