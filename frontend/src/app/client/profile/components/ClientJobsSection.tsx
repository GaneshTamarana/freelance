"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Briefcase } from "lucide-react";

interface ClientJobsSectionProps {
  projects?: any[];
  isOwnProfile?: boolean;
  readOnly?: boolean;
}

export default function ClientJobsSection({
  projects = [],
  isOwnProfile = false,
  readOnly = false,
}: ClientJobsSectionProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"open" | "past">("open");

  const openProjects = projects.filter(
    (project: any) =>
      project.status === "open" ||
      project.status === "OPEN" ||
      project.status === "in_review"
  );

  const pastProjects = projects.filter(
    (project: any) =>
      project.status === "closed" ||
      project.status === "CLOSED" ||
      project.status === "completed" ||
      project.status === "awarded"
  );

  const currentList = activeTab === "open" ? openProjects : pastProjects;

  return (
    <div className="flex flex-col gap-4 font-sans">
      {/* Filter Tabs */}
      <div className="p-1.5 bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs flex flex-wrap items-center gap-1 min-h-[48px]">
        <button
          type="button"
          onClick={() => setActiveTab("open")}
          className={`flex-1 py-2 rounded-md font-semibold text-sm sm:text-[14.5px] leading-[19px] text-center transition-all cursor-pointer ${
            activeTab === "open"
              ? "bg-brand-primary text-white shadow-xs"
              : "text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800/80"
          }`}
        >
          Open Projects ({openProjects.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("past")}
          className={`flex-1 py-2 rounded-md font-semibold text-sm sm:text-[14.5px] leading-[19px] text-center transition-all cursor-pointer ${
            activeTab === "past"
              ? "bg-brand-primary text-white shadow-xs"
              : "text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800/80"
          }`}
        >
          Past Projects ({pastProjects.length})
        </button>
      </div>

      {/* Projects List */}
      <div className="flex flex-col gap-3">
        {currentList.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 p-8 shadow-2xs text-center flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-md bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400">
              <Briefcase size={22} />
            </div>
            <p className="text-sm text-slate-500 dark:text-zinc-400 italic">
              {activeTab === "open" ? "No open projects posted yet." : "No past projects in history."}
            </p>
            {activeTab === "open" && isOwnProfile && !readOnly && (
              <button
                type="button"
                onClick={() => router.push("/client/projects/create")}
                className="px-4.5 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-semibold text-sm rounded-md transition-all shadow-xs cursor-pointer"
              >
                Post a Project
              </button>
            )}
          </div>
        ) : (
          currentList.map((project: any) => {
            const budgetStr = project.budgetMax
              ? `₹${project.budgetMax.toLocaleString()}`
              : project.budgetMin
                ? `₹${project.budgetMin.toLocaleString()}`
                : "Contact for budget";

            const postedText = project.createdAt
              ? `Posted ${new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }).format(new Date(project.createdAt))}`
              : "Posted recently";

            const targetUrl = isOwnProfile
              ? `/client/projects/${project._id || project.id}`
              : `/seller/project/${project._id || project.id}`;

            const isOpen =
              project.status === "open" ||
              project.status === "OPEN" ||
              project.status === "in_review";

            return (
              <div
                key={project._id || project.id}
                onClick={() => router.push(targetUrl)}
                className="group bg-white dark:bg-zinc-900 rounded-md p-4 sm:p-[22px_26px] shadow-2xs hover:shadow-md border border-slate-200/80 dark:border-zinc-800 hover:border-brand-primary/30 dark:hover:border-brand-primary/40 transition-all cursor-pointer flex flex-col gap-3.5"
              >
                {/* Top Row: Title + Status + Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-3 w-full">
                  <div className="min-w-0 flex-1 w-full">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base leading-[22px] text-slate-900 dark:text-zinc-50 group-hover:text-brand-primary transition-colors break-words">
                        {project.title}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-medium text-xs leading-[16px] border ${
                          isOpen
                            ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                            : "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400"
                        }`}
                      >
                        {project.status || (isOpen ? "Open" : "Closed")}
                      </span>
                    </div>
                    {project.description && (
                      <p
                        className="pt-1.5 break-words line-clamp-2 text-sm leading-[22px] text-slate-600 dark:text-zinc-400 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                        dangerouslySetInnerHTML={{ __html: project.description }}
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t border-slate-100 dark:border-zinc-800 sm:border-t-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(targetUrl);
                      }}
                      className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover flex items-center gap-1 cursor-pointer py-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>VIEW</span>
                    </button>
                    {isOwnProfile && !readOnly && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/client/projects/edit?project=${project._id || project.id}`);
                        }}
                        className="font-bold text-sm leading-none uppercase text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover flex items-center gap-1 cursor-pointer py-1"
                      >
                        <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
                        <span>EDIT</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 4 Metric Boxes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="px-3 py-2 bg-slate-50 dark:bg-zinc-800/60 rounded-md text-center flex flex-col items-center justify-center">
                    <div className="font-semibold text-sm sm:text-[15px] leading-[20px] text-slate-900 dark:text-zinc-100">
                      {budgetStr}
                    </div>
                    <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
                      Budget
                    </div>
                  </div>
                  <div className="px-3 py-2 bg-slate-50 dark:bg-zinc-800/60 rounded-md text-center flex flex-col items-center justify-center">
                    <div className="font-semibold text-sm sm:text-[15px] leading-[20px] text-slate-900 dark:text-zinc-100 capitalize">
                      {project.experienceLevel || "Intermediate"}
                    </div>
                    <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
                      Level
                    </div>
                  </div>
                  <div className="px-3 py-2 bg-slate-50 dark:bg-zinc-800/60 rounded-md text-center flex flex-col items-center justify-center">
                    <div className="font-semibold text-sm sm:text-[15px] leading-[20px] text-slate-900 dark:text-zinc-100">
                      {project.durationDays ? `${Math.round(project.durationDays / 7)} weeks` : "Flexible"}
                    </div>
                    <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
                      Duration
                    </div>
                  </div>
                  <div className="px-3 py-2 bg-slate-50 dark:bg-zinc-800/60 rounded-md text-center flex flex-col items-center justify-center">
                    <div className="font-semibold text-sm sm:text-[15px] leading-[20px] text-slate-900 dark:text-zinc-100">
                      {project.proposalCount || 0}
                    </div>
                    <div className="text-xs leading-[16px] text-slate-500 dark:text-zinc-400">
                      Applicants
                    </div>
                  </div>
                </div>

                {/* Tags & Posted Date */}
                <div className="flex justify-between items-center pt-1 flex-wrap gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {(project.skillsRequired || []).map((tag: string) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 bg-brand-primary/10 text-brand-primary dark:text-brand-primary-light border border-brand-primary/20 rounded-md font-medium text-xs leading-[16px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-slate-500 dark:text-zinc-400">
                    {postedText}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
