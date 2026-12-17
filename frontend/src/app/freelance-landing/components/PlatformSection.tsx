"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

const CLIENT_BULLETS = [
  "Post a project in under 5 minutes",
  "Receive proposals within hours, not days",
  "Review portfolios, ratings & past work",
  "Pay per milestone, never upfront",
  "Full refund if work doesn't meet the brief",
];

const FREELANCER_BULLETS = [
  "Create a professional profile in minutes",
  "Get matched with relevant projects automatically",
  "Keep up to 95% of your earnings",
  "Get paid on time — guaranteed",
  "Build reputation with verified client reviews",
];

export default function PlatformSection() {
  const [tab, setTab] = useState<"hire" | "work">("hire");

  useEffect(() => {
    const handleHashCheck = () => {
      if (typeof window !== "undefined") {
        const hash = window.location.hash;
        const search = window.location.search;
        if (hash.includes("work") || hash.includes("freelancer") || search.includes("tab=work") || search.includes("tab=freelancer")) {
          setTab("work");
        } else if (hash.includes("hire") || hash.includes("client") || search.includes("tab=hire") || search.includes("tab=client")) {
          setTab("hire");
        }
      }
    };

    const handleCustomTabSwitch = (e: Event) => {
      const customEvent = e as CustomEvent<"hire" | "work">;
      if (customEvent.detail === "hire" || customEvent.detail === "work") {
        setTab(customEvent.detail);
      }
    };

    handleHashCheck();
    window.addEventListener("hashchange", handleHashCheck);
    window.addEventListener("popstate", handleHashCheck);
    window.addEventListener("switch-platform-tab", handleCustomTabSwitch);
    return () => {
      window.removeEventListener("hashchange", handleHashCheck);
      window.removeEventListener("popstate", handleHashCheck);
      window.removeEventListener("switch-platform-tab", handleCustomTabSwitch);
    };
  }, []);

  const CheckIcon = () => (
    <svg className="w-[18px] h-[18px] text-blue-500 shrink-0 mt-[2px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );

  return (
    <section id="how-it-works" className="py-14 sm:py-20 lg:py-24 bg-white dark:bg-zinc-950 scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">

        {/* HEADER */}
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-[26px] sm:text-[30px] lg:text-[34px] xl:text-[38px] font-bold text-slate-900 dark:text-white mb-3 sm:mb-4 tracking-tight">
            One platform, built for both sides
          </h2>
          <p className="text-slate-500 dark:text-zinc-400 max-w-lg mx-auto text-[14px] sm:text-[16px] px-4">
            Whether you need expert help or you are the expert — FreelanceHub works for you.
          </p>
        </div>

        {/* TOGGLE SWITCH WITH SMOOTH SLIDER ANIMATION */}
        <div className="flex justify-center mb-10 sm:mb-16">
          <div className="relative inline-flex bg-slate-100 dark:bg-zinc-800/80 p-1.5 rounded-full border border-slate-200/80 dark:border-zinc-700">
            <button
              onClick={() => setTab("hire")}
              className={`relative z-10 text-[13px] sm:text-[15px] py-2 sm:py-2.5 px-5 sm:px-8 rounded-full transition-colors duration-200 cursor-pointer ${
                tab === "hire"
                  ? "text-white font-bold"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-semibold"
              }`}
            >
              {tab === "hire" && (
                <motion.span
                  layoutId="activePlatformTab"
                  className="absolute inset-0 bg-[#0066FF] rounded-full shadow-sm"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <span className="relative z-10">I need to hire</span>
            </button>

            <button
              onClick={() => setTab("work")}
              className={`relative z-10 text-[13px] sm:text-[15px] py-2 sm:py-2.5 px-5 sm:px-8 rounded-full transition-colors duration-200 cursor-pointer ${
                tab === "work"
                  ? "text-white font-bold"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-semibold"
              }`}
            >
              {tab === "work" && (
                <motion.span
                  layoutId="activePlatformTab"
                  className="absolute inset-0 bg-[#0066FF] rounded-full shadow-sm"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                />
              )}
              <span className="relative z-10">I want to work</span>
            </button>
          </div>
        </div>

        {/* CONTENT GRID WITH ANIMATE PRESENCE */}
        <AnimatePresence mode="wait">
          {tab === "hire" ? (
            <motion.div
              key="hire"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start mx-auto"
            >
              {/* Left Side */}
              <div className="lg:pr-4">
                <h3 className="text-[22px] sm:text-[24px] lg:text-[26px] xl:text-[28px] font-bold text-slate-900 dark:text-white mb-4 sm:mb-5 tracking-tight leading-snug">
                  Get expert work done — without the risk
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 text-[14px] sm:text-[15px] leading-[1.7] mb-7 sm:mb-8">
                  Post your project and receive proposals from verified professionals. Your payment is held in escrow and only released when you&apos;re satisfied with the result.
                </p>
                <ul className="flex flex-col gap-3 sm:gap-3.5 mb-8 sm:mb-10">
                  {CLIENT_BULLETS.map((b) => (
                    <li key={b} className="flex items-start gap-3 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-zinc-300 font-medium">
                      <CheckIcon />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login?callbackUrl=/client/post-job" className="inline-flex items-center justify-center h-11 px-5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl transition-colors text-[15px] shadow-sm">
                  Post a project for free &rarr;
                </Link>
              </div>

              {/* Right Side */}
              <div>
                <div className="bg-slate-50/80 dark:bg-zinc-900 rounded-[24px] sm:rounded-[28px] p-4 sm:p-6 flex flex-col gap-3 sm:gap-3.5 border border-slate-100 dark:border-zinc-800">
                  <div className="bg-white dark:bg-zinc-800/80 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-zinc-700">
                    <div className="text-[11px] sm:text-[12px] font-medium text-slate-400 mb-1">New proposal received</div>
                    <div className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mb-1">React Developer · ₹1,500/hr</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400 flex items-center gap-1">
                      <span className="text-yellow-400 text-[12px]">★</span> 4.9 · 87 projects · Responds in ~1 hour
                    </div>
                  </div>
                  <div className="bg-white dark:bg-zinc-800/80 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-zinc-700">
                    <div className="text-[11px] sm:text-[12px] font-bold text-emerald-500 mb-1">✓ Milestone approved</div>
                    <div className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mb-1">Homepage design delivered</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400">Payment released to freelancer - ₹8,000</div>
                  </div>
                  <div className="bg-[#f0f7ff] dark:bg-blue-950/40 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 border border-blue-100/50 dark:border-blue-900/50">
                    <div className="text-[11px] sm:text-[12px] font-bold text-blue-600 dark:text-blue-400 mb-1">Your project is protected</div>
                    <div className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mb-0.5">₹24,000 in escrow</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400">Released only when you approve each milestone</div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="work"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start mx-auto"
            >
              {/* Left Side */}
              <div className="lg:pr-4">
                <h3 className="text-[22px] sm:text-[24px] lg:text-[26px] xl:text-[28px] font-bold text-slate-900 dark:text-white mb-4 sm:mb-5 tracking-tight leading-snug">
                  Turn your skills into a thriving freelance business
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 text-[14px] sm:text-[15px] leading-[1.7] mb-7 sm:mb-8">
                  Join thousands of professionals earning on their own terms. Build your profile, set your rate, and work with clients who value your expertise.
                </p>
                <ul className="flex flex-col gap-3 sm:gap-3.5 mb-8 sm:mb-10">
                  {FREELANCER_BULLETS.map((b) => (
                    <li key={b} className="flex items-start gap-3 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-zinc-300 font-medium">
                      <CheckIcon />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/onboarding?role=freelancer" className="inline-flex items-center justify-center h-11 px-5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl transition-colors text-[15px] shadow-sm">
                  Start earning today &rarr;
                </Link>
              </div>

              {/* Right Side */}
              <div>
                <div className="bg-slate-50/80 dark:bg-zinc-900 rounded-[24px] sm:rounded-[28px] p-4 sm:p-6 flex flex-col gap-3 sm:gap-3.5 border border-slate-100 dark:border-zinc-800">
                  <div className="bg-white dark:bg-zinc-800/80 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-zinc-700">
                    <div className="text-[11px] sm:text-[12px] font-medium text-slate-400 mb-1">New project match</div>
                    <div className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mb-1">Brand identity for SaaS startup - ₹12,000</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400">Matches your skills: Branding, Logo, Figma</div>
                  </div>
                  <div className="bg-white dark:bg-zinc-800/80 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-zinc-700">
                    <div className="text-[11px] sm:text-[12px] font-bold text-emerald-500 mb-1">✓ Payment received</div>
                    <div className="text-[14px] sm:text-[15px] font-bold text-slate-900 dark:text-white mb-1">₹9,500 deposited to your account</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400">Web redesign - Milestone 2 of 2</div>
                  </div>
                  <div className="bg-[#f0f7ff] dark:bg-blue-950/40 rounded-[14px] sm:rounded-[16px] p-4 sm:p-5 border border-blue-100/50 dark:border-blue-900/50">
                    <div className="text-[11px] sm:text-[12px] font-bold text-blue-600 dark:text-blue-400 mb-1">This month&apos;s earnings</div>
                    <div className="text-[26px] sm:text-[28px] font-extrabold text-slate-900 dark:text-white mb-0.5 tracking-tight">₹48,200</div>
                    <div className="text-[12px] sm:text-[13px] text-slate-500 dark:text-zinc-400">Across 6 active projects</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
}
