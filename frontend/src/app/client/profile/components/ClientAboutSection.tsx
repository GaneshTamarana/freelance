"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FileText, Pencil } from "lucide-react";

interface ClientAboutSectionProps {
  personal?: {
    bio?: string;
  };
  clientProfile?: {
    aboutCompany?: string;
    companyDescription?: string;
    timezone?: string;
    workingHoursStart?: string;
    workingHoursEnd?: string;
    workingDays?: string;
    preferredResponseTime?: string;
    contractType?: string;
    communicationMethods?: string[];
    meetingAvailability?: string;
  };
  isOwnProfile?: boolean;
  readOnly?: boolean;
}

export default function ClientAboutSection({
  personal = {},
  clientProfile = {},
  isOwnProfile = false,
  readOnly = false,
}: ClientAboutSectionProps) {
  const router = useRouter();

  const bioText =
    clientProfile.aboutCompany ||
    clientProfile.companyDescription ||
    personal.bio ||
    "";

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-[15px] p-4 sm:p-[26px_30px] shadow-2xs border border-slate-200/80 dark:border-zinc-800 duration-300 transition-all flex flex-col group font-sans">
      {/* Section Heading */}
      <div className="flex justify-between items-center h-[27px]">
        <div className="flex items-center gap-2.5">
          <div className="w-[27px] h-[27px] bg-slate-100 dark:bg-zinc-800 rounded-[11px] flex items-center justify-center shrink-0">
            <FileText className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-400" />
          </div>
          <h2 className="font-semibold text-base leading-none text-slate-900 dark:text-zinc-50">
            About &amp; Working Style
          </h2>
        </div>

        {isOwnProfile && !readOnly && (
          <button
            type="button"
            onClick={() => router.push("/client/profile/edit#working-style")}
            className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 px-2.5 rounded-md hover:bg-brand-primary/5"
          >
            <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>EDIT</span>
          </button>
        )}
      </div>

      {/* Bio Paragraph */}
      <div className="pt-4.5">
        <p className="text-sm sm:text-base leading-[26px] text-slate-700 dark:text-zinc-300 whitespace-pre-line">
          {bioText || (
            <span className="text-slate-400 dark:text-zinc-500 italic">No description provided.</span>
          )}
        </p>
      </div>

      {/* Grid of Metadata */}
      <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Timezone
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.timezone || "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Working Hours
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.workingHoursStart && clientProfile.workingHoursEnd
              ? `${clientProfile.workingHoursStart} – ${clientProfile.workingHoursEnd}`
              : "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Working Days
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.workingDays || "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Preferred Response Time
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.preferredResponseTime || "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Contract Type
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.contractType || "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Communication
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.communicationMethods && clientProfile.communicationMethods.length > 0
              ? clientProfile.communicationMethods.join(" + ")
              : "-"}
          </span>
        </div>

        <div className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-zinc-800 min-h-[38px] gap-2 sm:col-span-2">
          <span className="text-sm leading-[20px] text-slate-500 dark:text-zinc-400 shrink-0">
            Meeting Availability
          </span>
          <span className="font-medium text-sm leading-[20px] text-slate-900 dark:text-zinc-100 text-right">
            {clientProfile.meetingAvailability || "-"}
          </span>
        </div>
      </div>
    </div>
  );
}
