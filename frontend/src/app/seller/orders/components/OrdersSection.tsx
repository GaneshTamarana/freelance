'use client';

import React, { useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, Info, ArrowRight, Briefcase, Check, Clock } from 'lucide-react';

interface OrdersSectionProps {
  title: string;
  count: number;
  urgent?: boolean;
  accentColor?: 'amber' | 'blue' | 'teal' | 'gray' | 'purple';
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  emptyMessage?: string;
  emptyDescription?: string;
  mobileCarousel?: boolean;
  children: ReactNode;
}

export default function OrdersSection({
  title,
  count,
  urgent = false,
  accentColor = 'teal',
  collapsible = false,
  defaultCollapsed = false,
  emptyMessage,
  emptyDescription,
  mobileCarousel = false,
  children
}: OrdersSectionProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  // Determine styling based on section title
  const isRequests = title.toLowerCase().includes('request');
  const isCompleted = title.toLowerCase().includes('completed');
  const isActive = title.toLowerCase().includes('active');

  let iconSection = <Clock className="w-4 h-4 text-amber-500" />;
  let iconBg = 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/40';
  let badgeStyle = 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/80 dark:border-amber-900/40';
  let linkText = 'View all';
  let linkColor = 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-700';

  if (isRequests) {
    iconSection = <ArrowRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    iconBg = 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-900/40';
    badgeStyle = 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-900/40';
    linkText = 'View all requests';
    linkColor = 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-700';
  } else if (isActive) {
    iconSection = <Briefcase className="w-4 h-4 text-orange-600 dark:text-orange-400" />;
    iconBg = 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-900/40';
    badgeStyle = 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 border border-orange-200/80 dark:border-orange-900/40';
    linkText = 'View all active';
    linkColor = 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-700';
  } else if (isCompleted) {
    iconSection = <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    iconBg = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40';
    badgeStyle = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/40';
    linkText = 'View all completed';
    linkColor = 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-700';
  }

  return (
    <section className="space-y-4">
      {/* Section Header (Unboxed) */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          {/* Section Icon Badge */}
          <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
            {iconSection}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                {title}
              </h2>
              <span className={`px-2 py-0.5 rounded-full text-caption font-extrabold ${badgeStyle}`}>
                {count}
              </span>
              {urgent && count > 0 && (
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </div>
              )}
            </div>
            {/* Subtitle Description */}
            <p className="text-caption font-medium text-slate-500 dark:text-zinc-400 mt-1">
              {isRequests && "New opportunities from clients. Review and respond."}
              {isActive && "Projects that are currently in progress."}
              {isCompleted && "Successfully delivered projects."}
              {!isRequests && !isActive && !isCompleted && emptyDescription}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a href="#" className={`text-caption font-bold transition-all flex items-center gap-1 ${linkColor}`}>
            {linkText}
            <span className="text-caption font-extrabold">&gt;</span>
          </a>

          {collapsible && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 text-slate-400 dark:text-zinc-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-all border-0 bg-transparent cursor-pointer"
            >
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
        </div>
      </div>

      {/* Content Stack: 2-Column Card Grid */}
      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            {count === 0 && emptyMessage ? (
              <div className="py-8 flex flex-col items-center justify-center text-center bg-white dark:bg-zinc-950 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl px-6">
                <div className="w-10 h-10 rounded-lg bg-slate-50 dark:bg-zinc-900 flex items-center justify-center text-slate-400 dark:text-zinc-500 shadow-2xs mb-2.5 border border-slate-200/80 dark:border-zinc-800">
                  <Info size={18} />
                </div>
                <h3 className="text-body-sm font-bold text-slate-900 dark:text-white mb-0.5">{emptyMessage}</h3>
                {emptyDescription && <p className="text-caption font-medium text-slate-400 dark:text-zinc-500 max-w-xs">{emptyDescription}</p>}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                {children}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
