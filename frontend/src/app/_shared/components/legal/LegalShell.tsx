"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Printer } from "lucide-react";

interface LegalShellProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  version: string;
  children: React.ReactNode;
}

const LEGAL_TABS = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Escrow Agreement", href: "/escrow-agreement" },
  { label: "Cookie Policy", href: "/cookies" },
];

export default function LegalShell({
  title,
  subtitle,
  lastUpdated,
  version,
  children,
}: LegalShellProps) {
  const pathname = usePathname();

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-plus-jakarta pb-24">
      {/* Top Document Switcher Sub-nav */}
      <div className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 py-2.5 overflow-x-auto">
          <nav className="flex items-center gap-6">
            {LEGAL_TABS.map((tab) => {
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`text-xs sm:text-sm font-semibold pb-1 border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400 font-bold"
                      : "border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <button
            onClick={handlePrint}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
            title="Print or Save as PDF"
          >
            <Printer size={13} />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Main Document Body */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-10">
        
        {/* Document Header */}
        <header className="pb-6 border-b border-slate-200 dark:border-zinc-800 space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            {title}
          </h1>
          <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
            Last Updated: <span className="text-slate-800 dark:text-zinc-200 font-semibold">{lastUpdated}</span> · Version {version}
          </div>
          {subtitle && (
            <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed pt-2 font-normal">
              {subtitle}
            </p>
          )}
        </header>

        {/* Legal Clauses Flow */}
        <div className="space-y-10 text-slate-800 dark:text-zinc-200">
          {children}
        </div>

      </main>
    </div>
  );
}
