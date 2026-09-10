"use client";

import React from "react";
import {
  BriefcaseBusiness,
  Clock3,
  Eye,
  MapPin,
  Sparkles,
} from "lucide-react";

interface ProfileVisibilitySectionProps {
  showLocation: boolean;
  showLocalTime: boolean;
  showSkillsState: boolean;
  showWorkHistoryState: boolean;
  onToggleLocation: () => void;
  onToggleLocalTime: () => void;
  onToggleSkills: () => void;
  onToggleWorkHistory: () => void;
}

const ToggleButton = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
  <button
    type="button"
    onClick={onChange}
    className={`w-9 h-5 rounded-full relative transition-colors duration-200 focus:outline-none shrink-0 ${checked ? 'bg-[#0066FF]' : 'bg-slate-200'}`}
  >
    <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 shadow-sm transform transition-transform duration-200 ${checked ? 'translate-x-[18px]' : 'translate-x-[2px]'}`} />
  </button>
);

export default function ProfileVisibilitySection({
  showLocation,
  showLocalTime,
  showSkillsState,
  showWorkHistoryState,
  onToggleLocation,
  onToggleLocalTime,
  onToggleSkills,
  onToggleWorkHistory
}: ProfileVisibilitySectionProps) {
  return (
    <div className="w-full font-plus-jakarta">
      {/* Header */}
      <div className="mb-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
            <Eye className="h-4 w-4" />
          </div>

          <div>
            <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-lg">
              Profile Visibility
            </h3>

            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
              Choose what clients can see on your profile.
            </p>
          </div>
        </div>
      </div>

      {/* Visibility Options */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        {/* Location */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 dark:bg-zinc-900 dark:text-zinc-400">
              <MapPin className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                Show Location
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400 dark:text-zinc-500">
                Let clients know your general location
              </p>
            </div>
          </div>

          <ToggleButton
            checked={showLocation}
            onChange={onToggleLocation}
          />
        </div>

        {/* Local Time */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 dark:bg-zinc-900 dark:text-zinc-400">
              <Clock3 className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                Show Local Time
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400 dark:text-zinc-500">
                Help clients know when you're available
              </p>
            </div>
          </div>

          <ToggleButton
            checked={showLocalTime}
            onChange={onToggleLocalTime}
          />
        </div>

        {/* Skills */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 dark:bg-zinc-900 dark:text-zinc-400">
              <Sparkles className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                Show My Skills
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400 dark:text-zinc-500">
                Display your skills and expertise
              </p>
            </div>
          </div>

          <ToggleButton
            checked={showSkillsState}
            onChange={onToggleSkills}
          />
        </div>

        {/* Work History */}
        <div className="flex items-center justify-between gap-4 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 dark:bg-zinc-900 dark:text-zinc-400">
              <BriefcaseBusiness className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                Show Work History
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400 dark:text-zinc-500">
                Let clients view your previous experience
              </p>
            </div>
          </div>

          <ToggleButton
            checked={showWorkHistoryState}
            onChange={onToggleWorkHistory}
          />
        </div>
      </div>
    </div>
  );
}
