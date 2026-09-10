"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ShieldCheck,
  Zap,
  Briefcase,
  Sparkles,
  CheckCircle2,
  Layers,
  MessageSquare,
  Wallet,
  ArrowRight,
  TrendingUp
} from "lucide-react";

export default function ForFreelancersSection() {
  const { data: session } = useSession();

  const roles: string[] = (session?.user as any)?.roles ?? [];
  const primaryRole = ((session?.user as any)?.role || "").toLowerCase();
  const hasFreelancer =
    roles.some((r: string) => r.toLowerCase() === "freelancer" || r.toLowerCase() === "seller") ||
    primaryRole === "freelancer" ||
    primaryRole === "seller";

  // If already logged in & has no seller role -> /onboarding?role=freelancer
  // If already logged in & has seller role -> /seller/marketplace
  // If not logged in -> /login?callbackUrl=/onboarding?role=freelancer
  const becomeSellerHref = session
    ? (hasFreelancer ? "/seller/marketplace" : "/onboarding?role=freelancer")
    : "/login?callbackUrl=/onboarding?role=freelancer";

  return (
    <section id="for-freelancers" className="py-16 sm:py-24 bg-[#eaf4ff] dark:bg-zinc-900/50 border-t border-slate-200/80 dark:border-zinc-800 font-plus-jakarta">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-3xl p-8 sm:p-12 lg:p-14 shadow-sm relative overflow-hidden">
          {/* Subtle background ambient gradient */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 dark:bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center relative z-10">
            {/* Left Column — Value Proposition */}
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-block text-[#0052ff] dark:text-blue-400 text-xs sm:text-[13px] font-extrabold tracking-wider uppercase px-3 py-1 bg-blue-50 dark:bg-blue-950/60 rounded-full border border-blue-100 dark:border-blue-900/50 shadow-2xs">
                For Independent Talent
              </span>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.15]">
                Turn your expertise into a{" "}
                <span className="text-[#0284c7] dark:text-[#38bdf8]">
                  thriving freelance business.
                </span>
              </h2>

              <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                Publish custom service gigs, send proposals on verified client briefs, and collaborate with 100% guaranteed milestone escrow protection on every order.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href={becomeSellerHref}
                  className="px-7 py-3.5 bg-[#0052ff] hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 group"
                >
                  <span>Become a Seller &rarr;</span>
                </Link>
                <div className="text-xs text-slate-500 dark:text-zinc-400 font-semibold flex items-center gap-2 px-1">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>Free to join • Zero upfront fees</span>
                </div>
              </div>
            </div>

            {/* Right Column — 4 Authentic Seller Pillars */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-[#0052ff] dark:text-blue-400 flex items-center justify-center mb-3">
                  <Layers size={20} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 mb-1">
                  Tiered Service Packages
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  List custom Basic, Standard, and Premium packages with set delivery times.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <ShieldCheck size={20} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 mb-1">
                  100% Escrow Security
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Milestones are fully funded by the client before you write a single line of code.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3">
                  <MessageSquare size={20} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 mb-1">
                  Live Workroom Workspace
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Built-in chat, file sharing, milestone checkpoints, and client approval flows.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                  <Wallet size={20} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 mb-1">
                  Fast Payout Releases
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Withdraw earnings directly to Bank, PayPal, or Stripe upon client approval.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
