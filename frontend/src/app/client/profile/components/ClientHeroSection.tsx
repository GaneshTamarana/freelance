"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Globe,
  Clock,
  Pencil,
  User,
  ShieldCheck,
  MessageCircle,
  Star
} from "lucide-react";

interface ClientHeroSectionProps {
  personal?: {
    name?: string;
    avatar?: string;
    location?: string;
    createdAt?: string;
    updatedAt?: string;
    privacySettings?: any;
    contactPerson?: string;
  };
  clientProfile?: {
    companyName?: string;
    companyLogo?: string;
    location?: string;
    companyWebsite?: string;
    website?: string;
    contactPerson?: string;
    preferredResponseTime?: string;
  };
  stats?: {
    reviews?: any[];
    reviewsCount?: number;
    hireRate?: number;
    totalHires?: number;
    totalProjects?: number;
    repeatHireRate?: number;
    totalSpent?: number;
  };
  avgBudgetStr?: string;
  isOwnProfile?: boolean;
  readOnly?: boolean;
  onOpenMessageModal?: () => void;
}

export default function ClientHeroSection({
  personal = {},
  clientProfile = {},
  stats = {},
  avgBudgetStr = "₹0",
  isOwnProfile = false,
  readOnly = false,
  onOpenMessageModal,
}: ClientHeroSectionProps) {
  const router = useRouter();

  const clientName = clientProfile.companyName || personal.name || "Client";
  const avatarUrl = clientProfile.companyLogo || personal.avatar || "";
  const locationText = clientProfile.location || personal.location || "";
  const websiteUrl = clientProfile.companyWebsite || clientProfile.website || "";
  const contactPerson = clientProfile.contactPerson || personal.contactPerson || "";
  const isShowOnline = personal.privacySettings?.showOnline !== false;

  const initials = clientName
    .split(" ")
    .map((n: string) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "CL";

  // Last active calculation
  const getLastActiveText = (updatedAt?: string) => {
    if (!updatedAt) return "";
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

  // Stats calculation
  const reviewsList = stats.reviews || [];
  const reviewsCount = stats.reviewsCount || reviewsList.length || 0;
  const avgRating = reviewsList.length > 0
    ? (reviewsList.reduce((acc: number, r: any) => acc + (r.rating || 0), 0) / reviewsList.length).toFixed(1)
    : "0.0";
  const hireRateVal = stats.hireRate !== undefined ? `${stats.hireRate}%` : "0%";
  const hireRatioText = `${stats.totalHires || 0} of ${stats.totalProjects || 0} projects`;
  const totalHiresCount = stats.totalHires || 0;
  const avgResponseText = clientProfile.preferredResponseTime || "Within 24 hrs";

  return (
    <div className="w-full bg-white dark:bg-zinc-900 rounded-[15px] border border-slate-200 dark:border-zinc-800 p-4 sm:p-[30px] pb-[26.25px] flex flex-col gap-[30px] shadow-2xs duration-300 transition-all group font-sans">
      {/* Top Header Row (Hero Container) */}
      <div className="w-full flex flex-col md:flex-row justify-between items-start md:items-start gap-[18.75px]">
        {/* Avatar + Text Info */}
        <div className="flex flex-col sm:flex-row items-start gap-[18.75px] md:max-w-[800px] lg:max-w-[950px] w-full">
          {/* Avatar */}
          <div className="relative shrink-0 w-[64px] h-[64px]">
            <div className="w-[64px] h-[64px] rounded-full border border-white dark:border-zinc-800 shadow-sm flex items-center justify-center text-white font-semibold text-[17px] leading-[26px] overflow-hidden bg-gradient-to-br from-brand-primary to-brand-primary-hover">
              {avatarUrl ? (
                <img src={avatarUrl} alt={clientName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-center flex items-center justify-center font-semibold text-[17px] leading-[26px] text-white">
                  {initials}
                </span>
              )}
            </div>
            {/* Online Dot */}
            {isShowOnline && (
              <span className="absolute right-0 bottom-0 w-[14px] h-[14px] bg-[#00D11F] border-2 border-white dark:border-zinc-900 rounded-full" />
            )}
          </div>

          {/* Info Container */}
          <div className="flex flex-col items-start p-0 w-full">
            {/* Row 1: Heading + Pill */}
            <div className="flex flex-wrap items-center gap-[7.5px] min-h-[24px]">
              <h1 className="font-bold text-[20px] sm:text-[22.5px] leading-[26px] tracking-tight text-slate-900 dark:text-zinc-50 break-words">
                {clientName}
              </h1>
              <div className="flex flex-row items-center px-2.5 py-1 gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-full shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-xs leading-[16px] text-emerald-700 dark:text-emerald-300">
                  Top Rated
                </span>
              </div>
            </div>

            {/* Row 2: Sub-info (Location, Website, Contact Person, Active) */}
            <div className="flex flex-row items-center pt-2 gap-3.5 sm:gap-4.5 min-h-[26px] flex-wrap text-slate-500 dark:text-zinc-400 text-sm sm:text-[15px]">
              {locationText && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <span>{locationText}</span>
                </div>
              )}
              {websiteUrl && (
                <div className="flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <a
                    href={websiteUrl.startsWith("http") ? websiteUrl : `https://${websiteUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-brand-primary hover:underline transition-colors"
                  >
                    {websiteUrl.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {contactPerson && (
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <span>{contactPerson}</span>
                </div>
              )}
              {lastActiveText && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <span>{lastActiveText}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Button: Edit for Owner, Message for Visitor */}
        <div className="flex flex-row justify-end items-center pt-1 w-full md:w-auto shrink-0 gap-2">
          {isOwnProfile && !readOnly ? (
            <button
              type="button"
              onClick={() => router.push("/client/profile/edit#personal-info")}
              className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 px-2.5 rounded-md hover:bg-brand-primary/5"
            >
              <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>EDIT</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenMessageModal}
              className="font-bold text-sm leading-none text-white bg-brand-primary hover:bg-brand-primary-hover px-5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 shrink-0"
            >
              <MessageCircle size={16} />
              <span>Message</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Row (6 Quick Stats Bar) */}
      <div className="w-full bg-slate-200/80 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-800 rounded-[15px] overflow-hidden min-h-[93px]">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-[1px]">
          {/* Stat 1: Rating */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-1 h-[27px]">
              <Star className="w-[16px] h-[16px] fill-amber-400 text-amber-400" />
              <span className="font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
                {avgRating}
              </span>
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Client Rating
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              {reviewsCount} reviews
            </div>
          </div>

          {/* Stat 2: Hire Rate */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="h-[27px] flex items-center font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {hireRateVal}
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Hire Rate
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              {hireRatioText}
            </div>
          </div>

          {/* Stat 3: Avg Budget */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="h-[27px] flex items-center font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {avgBudgetStr}
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Avg Budget
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              Per project
            </div>
          </div>

          {/* Stat 4: Hires Made */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="h-[27px] flex items-center font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {totalHiresCount}
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Hires Made
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              Total
            </div>
          </div>

          {/* Stat 5: Rehire Rate */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="h-[27px] flex items-center font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100">
              {stats.repeatHireRate !== undefined ? `${stats.repeatHireRate}%` : "0%"}
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Rehire Rate
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              {stats.totalHires || 0} hires
            </div>
          </div>

          {/* Stat 6: Response */}
          <div className="bg-white dark:bg-zinc-900 p-3 sm:p-[15px] min-h-[91px] flex flex-col items-center justify-center text-center">
            <div className="h-[27px] flex items-center font-semibold text-[17px] leading-[26px] text-slate-900 dark:text-zinc-100 truncate max-w-full px-1">
              {avgResponseText}
            </div>
            <div className="pt-1 font-semibold text-xs leading-[16px] text-slate-700 dark:text-zinc-300">
              Response
            </div>
            <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
              Avg reply
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
