'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Eye, Download, ArrowRight, Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getAvatarUrl } from '@/lib/utils';

interface CompletedOrderCardProps {
  order: any;
}

export default function CompletedOrderCard({ order }: CompletedOrderCardProps) {
  const router = useRouter();

  const title = order.projectTitle || order.gigId?.title || order.projectId?.title || "Completed Project";
  const clientName = order.clientId
    ? (order.clientId.companyName || order.clientId.clientProfile?.companyName || `${order.clientId.firstName || ''} ${order.clientId.lastName || ''}`.trim() || "Client")
    : "Client";
  
  const completedOn = order.completedAt 
    ? new Date(order.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : (order.updatedAt ? new Date(order.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : "Recently");

  const earned = order.totalAmount || order.totalPrice || 0;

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
      className="group relative bg-gradient-to-b from-emerald-50/40 via-white to-slate-50/30 dark:from-emerald-950/15 dark:via-zinc-950 dark:to-zinc-950/80 border border-emerald-100/80 dark:border-zinc-800 hover:border-emerald-300 dark:hover:border-emerald-800/80 rounded-2xl p-5 sm:p-5.5 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full shadow-2xs hover:shadow-md font-plus-jakarta"
    >
      {/* Top Header Row: Client Info (Left) + Highlighted Earned & Status (Right) */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (order.clientId?._id) router.push(`/profile/client/${order.clientId._id}?view=client`);
          }}
          className="flex items-center gap-3 min-w-0 cursor-pointer group/client"
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-50 dark:bg-zinc-900 flex items-center justify-center border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
              {clientAvatar ? (
                <img
                  src={getAvatarUrl(clientAvatar)}
                  alt={clientName}
                  className="w-full h-full object-cover group-hover/client:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-500 to-indigo-500 text-white text-caption font-bold">
                  {clientInitials}
                </div>
              )}
            </div>
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-950 shadow-2xs" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-body-sm font-bold text-slate-900 dark:text-white truncate leading-tight group-hover/client:text-indigo-600 transition-colors">
              {clientName}
            </span>
            <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mt-0.5">
              Client
            </span>
          </div>
        </div>

        {/* Earned Amount */}
        <div className="flex flex-col items-end shrink-0">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            ₹{earned.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Project Title */}
      <h3 className="text-body-reg font-extrabold text-slate-900 dark:text-white truncate tracking-tight mb-3 leading-snug">
        {title}
      </h3>

      {/* Minimal Visibility Metadata: Completed Date */}
      <div className="flex flex-wrap items-center gap-y-1.5 gap-x-2 text-caption text-slate-500 dark:text-zinc-400 font-medium mb-3.5">
        <span className="inline-flex items-center gap-1 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 px-2 py-1 rounded-md text-[11px]">
          <Calendar size={12} className="text-slate-400 dark:text-zinc-500" />
          <span>Delivered on {completedOn}</span>
        </span>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800/80 mt-auto">
        {/* Status Badge in Bottom-Left Corner */}
        <span className="px-2.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-md text-[10px] font-bold uppercase tracking-wider border border-emerald-200/60 dark:border-emerald-900/40">
          COMPLETED
        </span>

        {/* View Project Button */}
        <button
          type="button"
          onClick={handleRowClick}
          className="h-8 px-3.5 rounded-lg border border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 font-bold text-caption flex items-center gap-1 transition-all duration-200 hover:bg-emerald-600 hover:text-white hover:border-transparent hover:shadow-sm active:scale-95 cursor-pointer"
        >
          <span>View Project</span>
          <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.div>
  );
}
