"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { useSession } from "next-auth/react";

interface BreadcrumbsProps {
  categoryName: string;
  subService?: string | null;
  onClearSubService?: () => void;
  accentColor?: string;
}

function nameToSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ & /g, "-")
    .replace(/ /g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export default function CategoryBreadcrumbs({ categoryName, subService, onClearSubService }: BreadcrumbsProps) {
  const { data: session } = useSession();
  const categorySlug = nameToSlug(categoryName);
  const activeTitle = subService || categoryName;

  const roles: string[] = (session?.user as any)?.roles ?? [];
  const primaryRole = ((session?.user as any)?.role || "").toLowerCase();
  const hasFreelancer =
    roles.some((r: string) => r.toLowerCase() === "freelancer" || r.toLowerCase() === "seller") ||
    primaryRole === "freelancer" ||
    primaryRole === "seller";
  const hasClient = roles.some((r: string) => r.toLowerCase() === "client") || primaryRole === "client";

  const homeHref = session
    ? (hasClient ? "/client/marketplace" : hasFreelancer ? "/seller/marketplace" : "/")
    : "/";

  return (
    <div className="relative w-full flex flex-col sm:flex-row sm:items-center justify-between py-1.5 sm:py-2 min-h-[44px] gap-2 select-none font-plus-jakarta tracking-tight">
      {/* ── LEFT: PARENT BREADCRUMB PATH ────────────────────────────────── */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-400 dark:text-zinc-500 shrink-0 z-10">
        <Link
          href={homeHref}
          className="text-slate-400 dark:text-zinc-500 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors flex items-center shrink-0"
          title={session ? "Marketplace" : "Home"}
        >
          <Home className="w-4 h-4 text-slate-400 dark:text-zinc-500 shrink-0" />
        </Link>

        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-zinc-600 shrink-0" />

        {subService ? (
          <Link
            href={`/category/${categorySlug}`}
            onClick={onClearSubService}
            className="text-slate-400 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors font-medium text-xs sm:text-sm"
          >
            {categoryName}
          </Link>
        ) : (
          <span className="text-slate-400 dark:text-zinc-400 font-medium text-xs sm:text-sm">
            {categoryName}
          </span>
        )}
      </nav>

      {/* ── CENTER: DETACHED CURRENT SECTION HEADING ─────────────────────── */}
      <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:top-1/2 sm:-translate-y-1/2 text-center z-0 w-full sm:w-auto">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          {activeTitle}
        </h1>
      </div>
    </div>
  );
}
