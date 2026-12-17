/**
 * EduToast — Custom toast system for FreelanceHub
 *
 * Usage anywhere in the app:
 *   import { showToast } from "@/components/ui/EduToast";
 *   showToast({ title: "Done!", description: "...", variant: "success" });
 *
 * Variants: "success" | "error" | "warning" | "info"
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";

/* ─── Types ──────────────────────────────────────────────────── */
export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastItem {
    id: string;
    title: string;
    description?: string;
    variant?: ToastVariant;
    duration?: number; // ms, default 4500
}

/* ─── Global store (vanilla — no React context needed) ────────── */
type Listener = (toasts: ToastItem[]) => void;
let _toasts: ToastItem[] = [];
const _listeners: Set<Listener> = new Set();

function _emit() {
    _listeners.forEach(fn => fn([..._toasts]));
}

export function showToast(toast: Omit<ToastItem, "id">) {
    const item: ToastItem = { duration: 4500, variant: "success", ...toast, id: Math.random().toString(36).slice(2) };
    _toasts = [item, ..._toasts].slice(0, 5); // max 5 stacked
    _emit();
}

export function dismissToast(id: string) {
    _toasts = _toasts.filter(t => t.id !== id);
    _emit();
}

/** ─── Global store hook ─── */
function useToastStore() {
    const [toasts, setToasts] = useState<ToastItem[]>([..._toasts]);
    useEffect(() => {
        _listeners.add(setToasts);
        return () => { _listeners.delete(setToasts); };
    }, []);
    return toasts;
}

/* ─── Variant config ─────────────────────────────────────────── */
const VARIANTS: Record<ToastVariant, {
    icon: React.ReactNode;
    iconBg: string;
    bar: string;
    bg: string;
    border: string;
    titleColor: string;
}> = {
    success: {
        icon: <CheckCircle2 className="h-5 w-5 text-white" />,
        iconBg: "bg-emerald-500",
        bar: "bg-emerald-500",
        bg: "bg-white",
        border: "border-emerald-100",
        titleColor: "text-gray-900",
    },
    error: {
        icon: <XCircle className="h-5 w-5 text-white" />,
        iconBg: "bg-rose-500",
        bar: "bg-rose-500",
        bg: "bg-white",
        border: "border-rose-100",
        titleColor: "text-gray-900",
    },
    warning: {
        icon: <AlertTriangle className="h-5 w-5 text-white" />,
        iconBg: "bg-amber-500",
        bar: "bg-amber-500",
        bg: "bg-white",
        border: "border-amber-100",
        titleColor: "text-gray-900",
    },
    info: {
        icon: <Info className="h-5 w-5 text-white" />,
        iconBg: "bg-[#0066FF]",
        bar: "bg-[#0066FF]",
        bg: "bg-white",
        border: "border-blue-100",
        titleColor: "text-gray-900",
    },
};

/* ─── Single Toast Card ──────────────────────────────────────── */
function ToastCard({ toast }: { toast: ToastItem }) {
    const cfg = VARIANTS[toast.variant ?? "success"];
    const duration = toast.duration ?? 4500;
    const [progress, setProgress] = useState(100);
    const paused = useRef(false);
    const elapsed = useRef(0);
    const lastTick = useRef<number | null>(null);
    const rafRef = useRef<number | null>(null);

    const tick = useCallback(() => {
        if (paused.current) { lastTick.current = null; rafRef.current = requestAnimationFrame(tick); return; }
        const now = performance.now();
        if (lastTick.current !== null) elapsed.current += now - lastTick.current;
        lastTick.current = now;
        const pct = Math.max(0, 100 - (elapsed.current / duration) * 100);
        setProgress(pct);
        if (elapsed.current >= duration) { dismissToast(toast.id); return; }
        rafRef.current = requestAnimationFrame(tick);
    }, [duration, toast.id]);

    useEffect(() => {
        rafRef.current = requestAnimationFrame(tick);
        return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    }, [tick]);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: 80, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.94, transition: { duration: 0.18 } }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            onMouseEnter={() => { paused.current = true; }}
            onMouseLeave={() => { paused.current = false; lastTick.current = null; }}
            className={`
        relative w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden
        rounded-2xl border ${cfg.border} ${cfg.bg}
        shadow-2xl shadow-black/10
        backdrop-blur-xl
      `}
        >
            {/* Content row */}
            <div className="flex items-start gap-4 px-5 py-4 pr-11">

                {/* Icon bubble */}
                <div className={`mt-0.5 h-9 w-9 shrink-0 rounded-xl flex items-center justify-center shadow-md ${cfg.iconBg} shadow-black/10`}>
                    {cfg.icon}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0 space-y-0.5">
                    <p className={`text-sm font-bold leading-tight ${cfg.titleColor}`}>{toast.title}</p>
                    {toast.description && (
                        <p className="text-xs text-gray-500 font-medium leading-relaxed">{toast.description}</p>
                    )}
                </div>
            </div>

            {/* Close button */}
            <button
                onClick={() => dismissToast(toast.id)}
                className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-300 hover:text-gray-600 hover:bg-gray-100 transition-all"
                aria-label="Dismiss"
            >
                <X className="h-3.5 w-3.5" />
            </button>

            {/* Progress bar */}
            <div className="h-[3px] w-full bg-gray-100 overflow-hidden rounded-b-2xl">
                <motion.div
                    className={`h-full rounded-full ${cfg.bar}`}
                    style={{ width: `${progress}%` }}
                    transition={{ duration: 0 }}
                />
            </div>
        </motion.div>
    );
}

/* ─── Container ──────────────────────────────────────────────── */
export function EduToaster() {
    const toasts = useToastStore();

    return createPortal(
        <div
            aria-live="polite"
            aria-label="Notifications"
            className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 items-end"
        >
            <AnimatePresence mode="popLayout">
                {toasts.map(t => <ToastCard key={t.id} toast={t} />)}
            </AnimatePresence>
        </div>,
        document.body
    );
}
