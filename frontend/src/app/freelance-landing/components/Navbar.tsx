"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Menu,
  ShieldCheck,
  HelpCircle,
  Sparkles,
  Briefcase,
  Layers,
  FileText,
  ChevronRight,
  Code2,
  Palette,
  Video,
  PenTool,
  TrendingUp,
  Brain,
  Database,
  DollarSign,
  Headphones,
  Compass
} from "lucide-react";
import { useSession } from "next-auth/react";
import HeaderAvatarSidebar from "@/app/_shared/HeaderAvatarSidebar";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: session } = useSession();
  const router = useRouter();

  const handleNavigateToPlatform = (targetTab: "hire" | "work", e?: React.MouseEvent) => {
    setMobileOpen(false);
    if (typeof window !== "undefined") {
      const el = document.getElementById("how-it-works");
      if (el) {
        if (e) e.preventDefault();
        window.history.replaceState(null, "", `/#how-it-works?tab=${targetTab}`);
        window.dispatchEvent(new CustomEvent("switch-platform-tab", { detail: targetTab }));
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        router.push(`/#how-it-works?tab=${targetTab}`);
      }
    }
  };

  const roles: string[] = (session?.user as any)?.roles ?? [];
  const primaryRole = ((session?.user as any)?.role || "").toLowerCase();
  const hasFreelancer =
    roles.some((r: string) => r.toLowerCase() === "freelancer" || r.toLowerCase() === "seller") ||
    primaryRole === "freelancer" ||
    primaryRole === "seller";
  const hasClient = roles.some((r: string) => r.toLowerCase() === "client") || primaryRole === "client";
  const hasAnyRole = hasFreelancer || hasClient;

  // Real navigation destinations based on role
  const marketplaceUrl = hasFreelancer && !hasClient ? "/seller/marketplace" : "/client/marketplace";
  const homeUrl = hasClient ? "/client/marketplace" : hasFreelancer ? "/seller/marketplace" : "/";

  const ChevronIcon = () => (
    <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0052ff] group-hover:-rotate-180 transition-all duration-300 ease-out shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
    </svg>
  );

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-slate-100 dark:border-zinc-800 transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 h-[64px] sm:h-[72px] lg:h-[80px] flex items-center justify-between">

        {/* LOGO */}
        <Link href={homeUrl} className="flex items-center gap-2.5 flex-shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0052ff] via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span className="text-slate-900 dark:text-white text-[20px] sm:text-[22px] font-bold tracking-tight">
            Edu<span className="text-[#0052ff]">Prova</span>
          </span>
        </Link>

        {/* DESKTOP NAV */}
        <nav className="hidden lg:flex items-center gap-7 xl:gap-9 h-full">



          {/* 1. Find Freelancers */}
          <Link
            href="/browse-freelancers"
            className="text-[14.5px] font-semibold text-slate-700 dark:text-zinc-200 hover:text-[#0066FF] dark:hover:text-blue-400 transition-colors"
          >
            Find Freelancers
          </Link>

          {/* 2. Find Projects */}
          <Link
            href="/browse-projects"
            className="text-[14.5px] font-semibold text-slate-700 dark:text-zinc-200 hover:text-[#0066FF] dark:hover:text-blue-400 transition-colors"
          >
            Find Projects
          </Link>

          {/* 3. How it works Dropdown */}
          <div className="relative group h-full flex items-center">
            <button className="text-[14.5px] font-semibold text-slate-700 dark:text-zinc-200 group-hover:text-[#0066FF] dark:group-hover:text-blue-400 transition-colors flex items-center gap-1.5 h-full cursor-pointer outline-none">
              How it works
              <ChevronIcon />
            </button>

            <div className="absolute top-[80px] left-[-20px] w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] border border-slate-100 dark:border-zinc-800 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-2 group-hover:translate-y-0 z-50 p-3">
              <div className="flex flex-col space-y-1">
                <Link
                  href="/#how-it-works?tab=hire"
                  onClick={(e) => handleNavigateToPlatform("hire", e)}
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0066FF] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0066FF] transition-colors">For Clients</span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Post briefs, review proposals &amp; hire verified talent</span>
                </Link>
                <Link
                  href="/#how-it-works?tab=work"
                  onClick={(e) => handleNavigateToPlatform("work", e)}
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0066FF] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0066FF] transition-colors">For Freelancers</span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Publish gigs, offer services &amp; get paid reliably</span>
                </Link>
                <Link
                  href="/escrow-agreement"
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0066FF] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0066FF] transition-colors flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-emerald-600" />
                    <span>Safe Escrow Protection</span>
                  </span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Funds locked until you approve final delivery</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 5. For Freelancers Dropdown */}
          <div className="relative group h-full flex items-center">
            <button className="text-[14.5px] font-semibold text-slate-700 dark:text-zinc-200 group-hover:text-[#0052ff] dark:group-hover:text-blue-400 transition-colors flex items-center gap-1.5 h-full cursor-pointer outline-none">
              For Freelancers
              <ChevronIcon />
            </button>

            <div className="absolute top-[80px] left-[-20px] w-80 bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] border border-slate-100 dark:border-zinc-800 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-2 group-hover:translate-y-0 z-50 p-3">
              <div className="flex flex-col space-y-1">
                <Link
                  href="/#for-freelancers"
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 hover:text-[#0052ff] rounded-xl transition-colors font-medium flex flex-col group/item border border-blue-100/60 dark:border-blue-900/30 mb-1"
                >
                  <span className="text-[#0052ff] dark:text-blue-400 font-bold mb-0.5 flex items-center justify-between">
                    <span>Freelancer Hub &amp; Earnings</span>
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/60 rounded-full">Guide</span>
                  </span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Calculate income, explore benefits &amp; FAQs</span>
                </Link>
                <Link
                  href={hasFreelancer ? "/seller/marketplace" : "/#for-freelancers"}
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0052ff] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0052ff] transition-colors">Find Client Projects</span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Browse verified briefs &amp; send proposals</span>
                </Link>
                <Link
                  href={hasFreelancer ? "/seller/create-gig" : session ? "/onboarding?role=freelancer" : "/login?callbackUrl=/seller/create-gig"}
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0052ff] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0052ff] transition-colors">Create a Gig</span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Package and sell your services with fixed rates</span>
                </Link>
                <Link
                  href={hasFreelancer ? "/seller/earnings" : "/#for-freelancers"}
                  className="p-3 text-[14px] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/70 hover:text-[#0052ff] rounded-xl transition-colors font-medium flex flex-col group/item"
                >
                  <span className="text-slate-900 dark:text-white font-semibold mb-0.5 group-hover/item:text-[#0052ff] transition-colors">Seller Earnings &amp; Payouts</span>
                  <span className="text-[12px] text-slate-500 dark:text-zinc-400 font-normal">Instant escrow withdrawals &amp; analytics</span>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* DESKTOP RIGHT ACTIONS */}
        <div className="hidden lg:flex items-center">
          {session ? (
            hasAnyRole ? (
              <div className="flex items-center">
                <Link
                  href={marketplaceUrl}
                  className="text-[14.5px] font-bold text-slate-700 dark:text-zinc-200 hover:text-[#0052ff] transition-colors"
                >
                  Workspace
                </Link>
                <span className="mx-4 text-slate-200 dark:text-zinc-700 select-none">|</span>
                <Link
                  href={hasClient ? "/client/post-job" : "/seller/marketplace"}
                  className="h-10 px-5 bg-[#0052ff] hover:bg-blue-700 text-white text-[14.5px] font-semibold rounded-xl flex items-center justify-center transition-all shadow-sm hover:shadow-md whitespace-nowrap active:scale-98"
                >
                  {hasClient ? "Post a project" : "Find Work"}
                </Link>
                <div className="ml-4">
                  <HeaderAvatarSidebar align="right" size={10} />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link
                  href="/onboarding"
                  className="h-10 px-5 bg-[#0052ff] hover:bg-blue-700 text-white text-[14px] font-semibold rounded-xl flex items-center justify-center transition-all shadow-sm hover:shadow-md whitespace-nowrap active:scale-98"
                >
                  Complete Onboarding
                </Link>
                <div>
                  <HeaderAvatarSidebar align="right" size={10} />
                </div>
              </div>
            )
          ) : (
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-[14.5px] font-bold text-slate-700 dark:text-zinc-200 hover:text-[#0066FF] transition-colors px-2 py-1">
                Sign in
              </Link>
              <Link
                href="/login?callbackUrl=/client/post-job"
                className="h-10 px-5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-[14.5px] font-semibold rounded-xl flex items-center justify-center transition-all shadow-sm hover:shadow-md whitespace-nowrap active:scale-98"
              >
                Post a project
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE RIGHT: Avatar/Sign in + Hamburger */}
        <div className="flex lg:hidden items-center gap-3">
          {session ? (
            <HeaderAvatarSidebar align="right" size={9} />
          ) : (
            <Link href="/login" className="text-[13px] font-bold text-slate-700 dark:text-zinc-200 hover:text-[#0052ff] transition-colors">
              Sign in
            </Link>
          )}
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER OVERLAY */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* MOBILE DRAWER PANEL */}
      <div
        className={`fixed top-0 right-0 h-full w-[88vw] max-w-[360px] bg-white dark:bg-zinc-950 z-[60] shadow-2xl flex flex-col transition-transform duration-300 ease-out lg:hidden ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
          <Link href={homeUrl} onClick={() => setMobileOpen(false)} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0052ff] flex items-center justify-center text-white">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <span className="text-slate-900 dark:text-white text-[19px] font-bold tracking-tight">Edu<span className="text-[#0052ff]">Prova</span></span>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Links */}
        <nav className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1">
          {session && (
            hasAnyRole ? (
              <Link
                href={marketplaceUrl}
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 text-[14.5px] font-bold text-[#0052ff] bg-blue-50 dark:bg-blue-950/40 rounded-xl transition-colors mb-2"
              >
                Workspace &rarr;
              </Link>
            ) : (
              <Link
                href="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 text-[14.5px] font-bold text-[#0052ff] bg-blue-50 dark:bg-blue-950/40 rounded-xl transition-colors mb-2"
              >
                Complete Onboarding &rarr;
              </Link>
            )
          )}

          <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-3 mt-2 mb-1">Platform Navigation</p>
          
          <button
            onClick={(e) => handleNavigateToPlatform("hire", e)}
            className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-[#0066FF] hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition-colors cursor-pointer"
          >
            <Compass size={15} className="text-slate-400" />
            <span>How it works (Clients)</span>
          </button>

          <button
            onClick={(e) => handleNavigateToPlatform("work", e)}
            className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-[#0066FF] hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition-colors cursor-pointer"
          >
            <Briefcase size={15} className="text-slate-400" />
            <span>How it works (Freelancers)</span>
          </button>

          <Link
            href="/browse-freelancers"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-[#0066FF] hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition-colors"
          >
            <Sparkles size={15} className="text-blue-500" />
            <span>Find Freelancers</span>
          </Link>

          <Link
            href="/browse-projects"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-[#0066FF] hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition-colors"
          >
            <Layers size={15} className="text-indigo-500" />
            <span>Find Projects</span>
          </Link>

          <div className="h-px bg-slate-100 dark:bg-zinc-800 my-2 mx-1" />

          <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-3 mt-1 mb-1">Platform &amp; Trust</p>
          <Link
            href="/hire"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-[13.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-[#0066FF] hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition-colors"
          >
            <Sparkles size={15} className="text-amber-500" />
            <span>Direct &amp; Enterprise Hire</span>
          </Link>
        </nav>

        {/* Drawer CTA Buttons */}
        <div className="px-4 pb-6 pt-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col gap-2.5">
          {session ? (
            hasAnyRole ? (
              <Link
                href={hasClient ? "/client/post-job" : "/seller/marketplace"}
                onClick={() => setMobileOpen(false)}
                className="w-full h-11 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl flex items-center justify-center text-[14.5px] transition-colors shadow-sm"
              >
                {hasClient ? "Post a project" : "Find Work"}
              </Link>
            ) : (
              <Link
                href="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="w-full h-11 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl flex items-center justify-center text-[14.5px] transition-colors shadow-sm"
              >
                Complete Onboarding
              </Link>
            )
          ) : (
            <>
              <Link
                href="/login?callbackUrl=/client/post-job"
                onClick={() => setMobileOpen(false)}
                className="w-full h-11 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl flex items-center justify-center text-[14.5px] transition-colors shadow-sm"
              >
                Post a project
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full h-11 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold rounded-xl flex items-center justify-center text-[14.5px] border border-slate-200 dark:border-zinc-700 transition-colors"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
