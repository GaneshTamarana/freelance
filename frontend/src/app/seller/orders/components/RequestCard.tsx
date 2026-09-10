'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Clock, Package, IndianRupee, Calendar, Star, Loader2, ArrowRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { freelanceApi } from '@/lib/freelance-api';
import CountdownTimer from './CountdownTimer';
import { getAvatarUrl } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface RequestCardProps {
  order: any;
}

export default function RequestCard({ order }: RequestCardProps) {
  const router = useRouter();
  const [isAccepting, setIsAccepting] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const queryClient = useQueryClient();

  const handleAccept = async () => {
    setIsAccepting(true);
    try {
      await freelanceApi.acceptOrder(order._id);
      toast.success('Order accepted! Waiting for client payment.');
      queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
      queryClient.invalidateQueries({ queryKey: ['seller-analytics'] });
    } catch (error: any) {
      const errMsg = error?.response?.data?.message || 'Failed to accept order. Please try again.';
      toast.error(errMsg);
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDecline = async () => {
    if (!window.confirm('Are you sure you want to decline this order request?')) return;
    setIsDeclining(true);
    try {
      await freelanceApi.declineOrder(order._id);
      toast.success('Order request declined successfully.');
      queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
      queryClient.invalidateQueries({ queryKey: ['seller-analytics'] });
    } catch (error: any) {
      const errMsg = error?.response?.data?.message || 'Failed to decline order. Please try again.';
      toast.error(errMsg);
    } finally {
      setIsDeclining(false);
    }
  };

  const clientName = order.clientId
    ? (order.clientId.companyName || order.clientId.clientProfile?.companyName || `${order.clientId.firstName || ''} ${order.clientId.lastName || ''}`.trim() || 'Client')
    : 'Client';
  const clientInitials = (order.clientId?.companyName || order.clientId?.clientProfile?.companyName)
    ? (order.clientId.companyName || order.clientId.clientProfile.companyName).slice(0, 2).toUpperCase()
    : order.clientId 
      ? `${order.clientId.firstName?.[0] || ''}${order.clientId.lastName?.[0] || ''}`.toUpperCase() || 'C'
      : 'C';
  
  const clientAvatar = order.clientId?.companyLogo || order.clientId?.clientProfile?.companyLogo || order.clientId?.avatar;
  
  const title = order.projectTitle || order.gigId?.title || 'Order Request';
  const budget = order.totalAmount || order.totalPrice || 0;
  const deadline = order.deadline || order.deliveryDeadline
    ? new Date(order.deadline || order.deliveryDeadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) 
    : 'N/A';
  
  const packageType = order.packageType 
    ? (order.packageType.charAt(0).toUpperCase() + order.packageType.slice(1).toLowerCase())
    : 'Standard';

  const requirementsText = order.requirements || order.requirementsText || order.description || 'No specific requirements provided.';

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-b from-indigo-50/40 via-white to-slate-50/30 dark:from-indigo-950/20 dark:via-zinc-950 dark:to-zinc-950/80 border border-indigo-100/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800/80 rounded-2xl p-5 sm:p-5.5 transition-all duration-200 shadow-2xs hover:shadow-md flex flex-col justify-between h-full font-plus-jakarta"
    >
      {/* Top Header: Client Info (Left) + Highlighted Price & Badge (Right) */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        {/* Client Profile */}
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (order.clientId?._id) router.push(`/profile/client/${order.clientId._id}?view=client`);
          }}
          className="flex items-center gap-3 cursor-pointer group/client min-w-0"
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-50 dark:bg-zinc-900 flex items-center justify-center border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
              {clientAvatar ? (
                <img 
                  className="w-full h-full object-cover group-hover/client:scale-105 transition-transform duration-300" 
                  src={getAvatarUrl(clientAvatar)} 
                  alt={clientName} 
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
            <div className="flex items-center gap-2">
              <h4 className="text-slate-900 dark:text-white text-body-sm font-bold truncate leading-tight group-hover/client:text-indigo-600 transition-colors">
                {clientName}
              </h4>
              <div className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 rounded flex items-center gap-0.5 border border-indigo-100 dark:border-indigo-900/40 shrink-0">
                <Star size={10} className="fill-indigo-500 text-indigo-500" />
                <span className="text-indigo-600 dark:text-indigo-400 text-[10px] font-extrabold">4.0</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-slate-400 dark:text-zinc-500 text-caption font-semibold uppercase tracking-wider">Client</span>
              <div className="w-1 h-1 bg-emerald-500 rounded-full" />
            </div>
          </div>
        </div>

        {/* Price & New Request Tag */}
        <div className="flex flex-col items-end shrink-0">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            ₹{budget.toLocaleString()}
          </span>
          <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-md text-[10px] font-bold uppercase tracking-wider border border-indigo-200/60 dark:border-indigo-900/40 mt-1">
            New Request
          </span>
        </div>
      </div>

      {/* Project Title & Description Brief */}
      <div className="mb-3">
        <h3 className="text-body-reg font-extrabold text-slate-900 dark:text-white leading-snug tracking-tight mb-1 line-clamp-1">
          {title}
        </h3>
        <p className="text-slate-500 dark:text-zinc-400 text-caption font-medium leading-relaxed line-clamp-2">
          {requirementsText}
        </p>
      </div>

      {/* Minimal Visibility Metadata: Package, Deadline & Status (Subtle Inline Chips) */}
      <div className="flex flex-wrap items-center gap-y-1.5 gap-x-2 text-caption text-slate-500 dark:text-zinc-400 font-medium mb-3.5">
        <span className="inline-flex items-center gap-1 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 px-2 py-1 rounded-md text-[11px]">
          <Package size={12} className="text-slate-400 dark:text-zinc-500" />
          <span className="font-semibold text-slate-700 dark:text-zinc-300">{packageType}</span>
        </span>
        <span className="inline-flex items-center gap-1 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 px-2 py-1 rounded-md text-[11px]">
          <Calendar size={12} className="text-slate-400 dark:text-zinc-500" />
          <span>Due {deadline}</span>
        </span>
        <span className="inline-flex items-center gap-1 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-amber-700 dark:text-amber-400 px-2 py-1 rounded-md text-[11px] font-semibold">
          <Clock size={12} />
          <span>Pending</span>
        </span>
      </div>

      {/* Expanded Client Brief description overlay */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mb-3.5 p-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl text-caption text-slate-600 dark:text-zinc-300 leading-relaxed font-medium"
          >
            <div className="font-extrabold text-slate-900 dark:text-white mb-1 flex items-center justify-between">
              <span>Full Client Requirements:</span>
              {order.requestExpiresAt && (
                <span className="text-[11px] text-red-600 dark:text-red-400 font-semibold flex items-center gap-1 leading-none">
                  <Clock size={11} className="text-red-500 shrink-0" />
                  <CountdownTimer target={order.requestExpiresAt} prefix="Expires in " className="text-[11px] font-semibold text-red-600 dark:text-red-400" />
                </span>
              )}
            </div>
            <p className="whitespace-pre-wrap">{requirementsText}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Row */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800/80 mt-auto">
        {/* View Full Brief Toggle */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 text-caption font-bold flex items-center gap-1 cursor-pointer bg-transparent border-0"
        >
          <span>{isExpanded ? 'Collapse' : 'View Full Brief'}</span>
          <ArrowRight size={12} className={`transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`} />
        </button>

        {/* Action Buttons (Decline & Accept) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDecline}
            disabled={isAccepting || isDeclining}
            className="h-8 px-3 rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 hover:border-red-200 dark:hover:border-red-900/60 text-slate-600 dark:text-zinc-400 font-bold text-caption flex items-center gap-1 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isDeclining ? (
              <Loader2 className="animate-spin" size={12} />
            ) : (
              <X size={13} />
            )}
            <span>Decline</span>
          </button>
          <button
            type="button"
            onClick={handleAccept}
            disabled={isAccepting || isDeclining}
            className="h-8 px-4 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 font-bold text-caption flex items-center gap-1.5 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 hover:text-white hover:border-transparent hover:shadow-sm disabled:opacity-50 active:scale-95 cursor-pointer"
          >
            {isAccepting ? (
              <Loader2 className="animate-spin" size={12} />
            ) : (
              <Check size={13} strokeWidth={2.5} />
            )}
            <span>Accept Order</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
