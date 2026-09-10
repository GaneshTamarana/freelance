"use client";

import React, { useState, useEffect, useRef } from "react";
import { LogIn, ArrowRight, Home, Loader2 } from "lucide-react";
import { signOut } from "next-auth/react";

// Single-flight global state emitter
type SessionModalListener = (isOpen: boolean) => void;
const listeners = new Set<SessionModalListener>();
let isModalOpen = false;

export const triggerSessionExpiredModal = () => {
  if (isModalOpen) return; // Single-flight lock: ignore additional 401 triggers
  isModalOpen = true;
  listeners.forEach((listener) => listener(true));
};

export const closeSessionExpiredModal = () => {
  isModalOpen = false;
  listeners.forEach((listener) => listener(false));
};

export const SessionExpiredModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleStateChange: SessionModalListener = (isOpen) => {
      setOpen(isOpen);
      if (isOpen) {
        previousActiveElement.current = document.activeElement as HTMLElement;
      } else {
        previousActiveElement.current?.focus();
        setLoading(false);
      }
    };

    listeners.add(handleStateChange);
    return () => {
      listeners.delete(handleStateChange);
    };
  }, []);

  // Keyboard accessibility & focus trap
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSessionExpiredModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!open) return null;

  const handleSignInAgain = async () => {
    setLoading(true);

    // Clear client-side token cache
    if (typeof window !== "undefined") {
      const globalRef = globalThis as any;
      if (globalRef.__sessionCache) {
        globalRef.__sessionCache.token = null;
        globalRef.__sessionCache.expiry = 0;
        globalRef.__sessionCache.promise = null;
      }
    }

    try {
      await signOut({ redirect: false });
    } catch (err) {
      console.error("Sign out error during session expiry renewal:", err);
    } finally {
      closeSessionExpiredModal();
      const currentPath = window.location.pathname + window.location.search;
      window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
    }
  };

  const handleGoHome = () => {
    closeSessionExpiredModal();
    window.location.href = "/";
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      aria-describedby="session-expired-desc"
      className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        ref={modalRef}
        className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-200 text-center"
      >
        {/* Header Icon */}
        <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center mx-auto mb-4 shadow-xs">
          <LogIn size={24} aria-hidden="true" />
        </div>

        <h3
          id="session-expired-title"
          className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight"
        >
          Session Expired
        </h3>
        <p
          id="session-expired-desc"
          className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed"
        >
          Your session has timed out due to token expiration or inactivity. Please sign in again to continue accessing your workspace and saved work.
        </p>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleSignInAgain}
            disabled={loading}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Redirecting...</span>
              </>
            ) : (
              <>
                <span>Sign In Again</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleGoHome}
            disabled={loading}
            className="w-full py-2 px-4 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Home size={14} />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};

