"use client";

import React from "react";
import {
  Settings,
  TrendingUp,
  Activity,
  CheckCircle2
} from "lucide-react";

interface ClientSidebarSectionProps {
  personal?: {
    createdAt?: string;
    updatedAt?: string;
    paymentMethods?: any[];
  };
  clientProfile?: {
    isVerifiedEmployer?: boolean;
    preferredResponseTime?: string;
  };
  stats?: {
    totalSpent?: number;
    hireRate?: number;
    repeatHireRate?: number;
    totalProjects?: number;
    totalHires?: number;
    avgHireTimeDays?: number;
    reviews?: any[];
  };
  openProjectsCount?: number;
  avgBudgetStr?: string;
  largestProjectStr?: string;
  openProjects?: any[];
}

export default function ClientSidebarSection({
  personal = {},
  clientProfile = {},
  stats = {},
  openProjectsCount = 0,
  avgBudgetStr = "₹0",
  largestProjectStr = "₹0",
  openProjects = [],
}: ClientSidebarSectionProps) {
  const isPaymentVerified =
    clientProfile.isVerifiedEmployer ||
    (personal.paymentMethods && personal.paymentMethods.length > 0) ||
    false;

  const totalSpentStr =
    stats.totalSpent !== undefined
      ? `₹${stats.totalSpent.toLocaleString("en-IN")}`
      : "₹0";

  const hireRateVal =
    stats.hireRate !== undefined ? `${stats.hireRate}%` : "0%";

  const memberSinceText = personal.createdAt
    ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
        new Date(personal.createdAt)
      )
    : "-";

  const getLastActiveText = (updatedAt?: string) => {
    if (!updatedAt) return "-";
    const diffMs = Date.now() - new Date(updatedAt).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Active just now";
    if (diffMins < 60) return `Active ${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `Active ${diffHours} hrs ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `Active ${diffDays} days ago`;
  };
  const lastActiveText = getLastActiveText(personal.updatedAt || personal.createdAt);
  const avgResponseText = clientProfile.preferredResponseTime || "Within 24 hrs";

  // Activities generator
  const activities = (openProjects || []).slice(0, 3).map((proj: any) => {
    const daysAgo = proj.createdAt
      ? Math.max(0, Math.round((Date.now() - new Date(proj.createdAt).getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    const timeText = daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo} days ago`;
    return {
      title: `Posted "${proj.title}"`,
      timeText,
      color: "bg-brand-primary",
    };
  });

  const reviewsList = stats.reviews || [];
  const reviewActivities = reviewsList.slice(0, 2).map((rev: any) => {
    const daysAgo = rev.createdAt
      ? Math.max(0, Math.round((Date.now() - new Date(rev.createdAt).getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    const timeText = daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo} days ago`;
    return {
      title: `Left ${rev.rating}★ review for freelancer`,
      timeText,
      color: "bg-emerald-500",
    };
  });

  const combinedActivities = [...activities, ...reviewActivities].slice(0, 4);

  return (
    <div className="flex flex-col gap-3 font-sans">
      {/* Sidebar Card 1: Client Overview */}
      <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[22px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 flex flex-col gap-4.5">
        {/* Section Heading */}
        <div className="flex items-center gap-2.5 h-[27px]">
          <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
            <Settings className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
          </div>
          <h3 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
            Client Overview
          </h3>
        </div>

        {/* Section 1: SPENDING */}
        <div className="flex flex-col">
          <span className="font-semibold text-xs leading-[16px] tracking-wider uppercase text-slate-400 dark:text-zinc-500 pb-2">
            SPENDING
          </span>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Total Spent</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">{totalSpentStr}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Avg Budget</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">{avgBudgetStr}</span>
          </div>
          <div className="flex justify-between items-center py-2 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Largest Project</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">{largestProjectStr}</span>
          </div>
        </div>

        {/* Section 2: HIRING */}
        <div className="flex flex-col pt-1">
          <span className="font-semibold text-xs leading-[16px] tracking-wider uppercase text-slate-400 dark:text-zinc-500 pb-2">
            HIRING
          </span>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Hire Rate</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">{hireRateVal}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Repeat Hire</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">
              {stats.repeatHireRate !== undefined ? `${stats.repeatHireRate}%` : "71%"}
            </span>
          </div>
          <div className="flex justify-between items-center py-2 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Open Projects</span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">{openProjectsCount}</span>
          </div>
        </div>

        {/* Section 3: ACTIVITY */}
        <div className="flex flex-col pt-1">
          <span className="font-semibold text-xs leading-[16px] tracking-wider uppercase text-slate-400 dark:text-zinc-500 pb-2">
            ACTIVITY
          </span>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Last Active</span>
            <span className="font-medium text-slate-900 dark:text-zinc-100">{lastActiveText}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Member Since</span>
            <span className="font-medium text-slate-900 dark:text-zinc-100">{memberSinceText}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-zinc-800 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Avg Response</span>
            <span className="font-medium text-slate-900 dark:text-zinc-100">{avgResponseText}</span>
          </div>
          <div className="flex justify-between items-center py-2 text-sm">
            <span className="text-slate-600 dark:text-zinc-400">Payment</span>
            {isPaymentVerified ? (
              <span className="font-semibold text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            ) : (
              <span className="font-medium text-sm text-slate-400 dark:text-zinc-500">
                Unverified
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Card 2: Hiring Insights */}
      <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[22px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 flex flex-col gap-4">
        {/* Section Heading */}
        <div className="flex items-center gap-2.5 h-[27px]">
          <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
            <TrendingUp className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
          </div>
          <h3 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
            Hiring Insights
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {stats.totalProjects ?? 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Projects Posted</div>
          </div>
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {stats.totalHires ?? 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Total Hires</div>
          </div>
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {hireRateVal}
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Hire Ratio</div>
          </div>
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3 flex flex-col items-center justify-center">
            <div className="font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {stats.avgHireTimeDays !== undefined ? `${stats.avgHireTimeDays}d` : "0d"}
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Avg Hire Time</div>
          </div>
        </div>
      </div>

      {/* Sidebar Card 3: Recent Activity */}
      <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[22px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 flex flex-col gap-4">
        {/* Heading */}
        <div className="flex items-center gap-2.5 h-[27px]">
          <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
            <Activity className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
          </div>
          <h3 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
            Recent Activity
          </h3>
        </div>

        {/* Timeline */}
        <div className="flex flex-col gap-3.5">
          {combinedActivities.length === 0 ? (
            <span className="text-sm text-slate-400 dark:text-zinc-500 italic">No recent activity</span>
          ) : (
            combinedActivities.map((act: any, index: number) => (
              <div key={index} className="flex items-start gap-2.5">
                <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${act.color}`} />
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-medium text-sm leading-[19px] text-slate-800 dark:text-zinc-200 truncate">
                    {act.title}
                  </span>
                  <span className="text-xs leading-[16px] text-slate-400 dark:text-zinc-500">
                    {act.timeText}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
