"use client";

import React, { useState, useEffect } from "react";
import ComposeMessageModal from "@/components/messaging/ComposeMessageModal";

// Modular Reusable Components
import ClientHeroSection from "@/app/client/profile/components/ClientHeroSection";
import ClientAboutSection from "@/app/client/profile/components/ClientAboutSection";
import ClientCompanyDetailsSection from "@/app/client/profile/components/ClientCompanyDetailsSection";
import ClientJobsSection from "@/app/client/profile/components/ClientJobsSection";
import ClientSidebarSection from "@/app/client/profile/components/ClientSidebarSection";

interface ClientProfileViewProps {
  data: any;
  isOwnProfile?: boolean;
  readOnly?: boolean;
  initialTab?: string;
}

export default function ClientProfileView({
  data,
  isOwnProfile = true,
  readOnly = false,
}: ClientProfileViewProps) {
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);

  useEffect(() => {
    if (isComposeModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isComposeModalOpen]);

  const p = data?.personal || {};
  const clientProfile = data?.clientProfile || data?.buyerProfile || p.clientProfile || {};
  const stats = data?.clientStats || {};
  const projectsList = data?.projects || [];

  const openProjects = projectsList.filter(
    (project: any) =>
      project.status === "open" ||
      project.status === "OPEN" ||
      project.status === "in_review"
  );

  const totalProjectBudget = projectsList.reduce(
    (acc: number, proj: any) => acc + (proj.budgetMax || proj.budgetMin || 0),
    0
  );
  const avgBudgetVal =
    projectsList.length > 0 ? Math.round(totalProjectBudget / projectsList.length) : 0;
  const avgBudgetStr = `₹${avgBudgetVal.toLocaleString("en-IN")}`;

  const largestProjectVal = projectsList.reduce(
    (max: number, proj: any) => Math.max(max, proj.budgetMax || proj.budgetMin || 0),
    0
  );
  const largestProjectStr = `₹${largestProjectVal.toLocaleString("en-IN")}`;

  const recipientId = p.id || p._id || clientProfile.userId || data?._id || "";
  const recipientName = clientProfile.companyName || p.name || "Client";

  return (
    <div className="w-full max-w-[1440px] mx-auto font-sans flex flex-col gap-3 text-slate-800 dark:text-zinc-100 animate-fadeIn pb-12">
      {/* 1. Hero Banner & 6 Quick Stats Bar */}
      <ClientHeroSection
        personal={p}
        clientProfile={clientProfile}
        stats={stats}
        avgBudgetStr={avgBudgetStr}
        isOwnProfile={isOwnProfile}
        readOnly={readOnly}
        onOpenMessageModal={() => setIsComposeModalOpen(true)}
      />

      {/* 2. Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* Left Column (8 cols / ~68% width) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* About & Working Style */}
          <ClientAboutSection
            personal={p}
            clientProfile={clientProfile}
            isOwnProfile={isOwnProfile}
            readOnly={readOnly}
          />

          {/* Company Details & Hiring Preferences */}
          <ClientCompanyDetailsSection
            clientProfile={clientProfile}
            isOwnProfile={isOwnProfile}
            readOnly={readOnly}
          />

          {/* Open & Past Projects */}
          <ClientJobsSection
            projects={projectsList}
            isOwnProfile={isOwnProfile}
            readOnly={readOnly}
          />
        </div>

        {/* Right Column Sidebar (4 cols / ~32% width) */}
        <div className="lg:col-span-4 lg:sticky lg:top-[80px] h-fit">
          <ClientSidebarSection
            personal={p}
            clientProfile={clientProfile}
            stats={stats}
            openProjectsCount={openProjects.length}
            avgBudgetStr={avgBudgetStr}
            largestProjectStr={largestProjectStr}
            openProjects={openProjects}
          />
        </div>
      </div>

      {/* Compose Message Modal */}
      {isComposeModalOpen && (
        <ComposeMessageModal
          isOpen={isComposeModalOpen}
          onClose={() => setIsComposeModalOpen(false)}
          recipientId={recipientId}
          recipientName={recipientName}
        />
      )}
    </div>
  );
}
