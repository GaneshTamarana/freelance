"use client";

import React, { useState, useEffect } from "react";
import { WifiOff, Wifi, X } from "lucide-react";

export const OfflineDetector: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [hasChanged, setHasChanged] = useState<boolean>(false);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    // Initial check
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
    }

    const handleOnline = () => {
      setIsOnline(true);
      setHasChanged(true);
      setDismissed(false);

      // Auto-dismiss the "back online" confirmation banner after 3.5s
      const timer = setTimeout(() => {
        setHasChanged(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setHasChanged(true);
      setDismissed(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // If online and no recent state change, or if user explicitly dismissed offline notification
  if ((isOnline && !hasChanged) || dismissed) return null;

  return (
    <aside
      aria-label="Network Connectivity Notice"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg animate-in slide-in-from-top-3 fade-in duration-300 pointer-events-none"
    >
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shadow-lg backdrop-blur-md ${
          isOnline
            ? "bg-emerald-900/90 text-emerald-50 border-emerald-700/80"
            : "bg-slate-900/95 dark:bg-zinc-900/95 text-slate-50 border-slate-700/80"
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
          {isOnline ? (
            <>
              <Wifi size={16} className="text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="font-bold">You're back online.</span>
            </>
          ) : (
            <>
              <WifiOff size={16} className="text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-bold text-amber-300">You're offline.</strong> Some actions may be unavailable until your connection is restored.
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white p-1 rounded-md transition-colors cursor-pointer shrink-0"
          aria-label="Dismiss connectivity notification"
        >
          <X size={14} />
        </button>
      </div>
    </aside>
  );
};
