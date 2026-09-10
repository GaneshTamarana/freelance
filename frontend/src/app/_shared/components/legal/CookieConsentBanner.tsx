"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, X, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const consent = localStorage.getItem("eduprova_cookie_consent");
      if (!consent) {
        // Small delay to prevent layout jump on initial load
        const timer = setTimeout(() => setIsVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem("eduprova_cookie_consent", "all");
    setIsVisible(false);
  };

  const handleEssentialOnly = () => {
    localStorage.setItem("eduprova_cookie_consent", "essential");
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.98 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 left-4 sm:left-auto z-50 max-w-md w-full"
        >
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 shadow-2xl shadow-slate-900/10 dark:shadow-black/50 font-plus-jakarta space-y-3.5 backdrop-blur-xl">
            
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/40">
                  <Cookie size={17} />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Cookie & Data Preferences
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                    We use cookies for security, escrow & analytics.
                  </span>
                </div>
              </div>

              <button
                onClick={handleEssentialOnly}
                aria-label="Close banner"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <p className="text-[12px] text-slate-600 dark:text-zinc-400 leading-relaxed font-medium">
              We use essential cookies to maintain secure sessions, escrow payments, and collaborative workrooms. Read our{" "}
              <Link
                href="/cookies"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Cookie Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Privacy Policy
              </Link>.
            </p>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                onClick={handleAcceptAll}
                className="flex-1 h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <ShieldCheck size={14} />
                <span>Accept All</span>
              </button>
              <button
                onClick={handleEssentialOnly}
                className="h-9 px-3.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Essential Only
              </button>
            </div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
