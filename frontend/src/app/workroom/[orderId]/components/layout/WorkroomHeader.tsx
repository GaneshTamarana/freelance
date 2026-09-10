"use client";

import React, { useState, useRef, useEffect } from "react";
import {
    AlertTriangle, ChevronLeft, FileText, MoreVertical,
    Download, ShieldCheck, Clock, Receipt, ExternalLink, ChevronDown
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

interface WorkroomHeaderProps {
    orderId: string;
    projectTitle: string;
    status: string;
    createdAt?: string;
    deadline?: string;
    onRaiseDispute?: () => void;
    onOpenDetails?: () => void;
    packageType?: 'basic' | 'standard' | 'premium';
    isClient?: boolean;
}

export default function WorkroomHeader({
    orderId,
    projectTitle,
    status,
    deadline,
    onRaiseDispute,
    onOpenDetails,
    packageType,
    isClient
}: WorkroomHeaderProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const userRole = (session?.user as any)?.role;
    const userRoles = (session?.user as any)?.roles || [];
    const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' || userRole === 'STAFF' ||
        userRoles.includes('SUPER_ADMIN') || userRoles.includes('ADMIN') || userRoles.includes('STAFF');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        if (isMenuOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isMenuOpen]);

    // Status styling mapping
    const statusStyles = React.useMemo(() => {
        const lower = (status || "").toLowerCase();
        if (lower.includes("pending")) {
            return {
                bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-300",
                dot: "bg-amber-500",
                label: "Pending Action"
            };
        }
        if (lower.includes("progress")) {
            return {
                bg: "bg-blue-50 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/60 text-blue-800 dark:text-blue-300",
                dot: "bg-blue-500",
                label: "In Progress"
            };
        }
        if (lower.includes("review") || lower.includes("delivered")) {
            return {
                bg: "bg-purple-50 dark:bg-purple-950/40 border-purple-200/80 dark:border-purple-800/60 text-purple-800 dark:text-purple-300",
                dot: "bg-purple-500 animate-pulse",
                label: "Under Review"
            };
        }
        if (lower.includes("complete")) {
            return {
                bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300",
                dot: "bg-emerald-500",
                label: "Completed"
            };
        }
        if (lower.includes("disputed") || lower.includes("dispute")) {
            return {
                bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-300",
                dot: "bg-rose-500",
                label: "Disputed"
            };
        }
        return {
            bg: "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200",
            dot: "bg-slate-500",
            label: status.toUpperCase().replace('_', ' ')
        };
    }, [status]);

    const handleBack = () => {
        const returnUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('returnUrl') : null;

        if (returnUrl) {
            router.push(decodeURIComponent(returnUrl));
        } else if (isAdmin) {
            window.location.href = 'https://app.eduprova.tech/dashboard/admin/freelance-disputes';
        } else if (window.history.length > 2) {
            router.back();
        } else if (isClient) {
            router.push('/client/orders');
        } else {
            router.push('/seller/orders');
        }
    };

    const renderNavigation = () => (
        <button
            onClick={handleBack}
            aria-label="Go back to dashboard"
            className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800/80 active:scale-95 transition-all shrink-0 flex items-center justify-center text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
        >
            <ChevronLeft size={20} strokeWidth={2.2} />
        </button>
    );

    const renderLeftContent = () => (
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 py-0.5">
            {renderNavigation()}
            <div className="flex items-center gap-3 min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate max-w-[200px] sm:max-w-[320px] md:max-w-[450px]">
                    {projectTitle}
                </h1>

                {/* Single Sleek Status Badge */}
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-tight border shadow-2xs shrink-0 ${statusStyles.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusStyles.dot}`} />
                    <span>{statusStyles.label}</span>
                </span>
            </div>
        </div>
    );

    const renderRightActions = () => (
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 py-0.5">
            {/* Subtle Escrow Protection Indicator */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/40 px-2.5 py-1 rounded-xl select-none shadow-2xs">
                <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Escrow Protected</span>
            </div>

            {/* Deadline Context */}
            {deadline && (
                <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-zinc-800/80 text-xs font-semibold text-slate-700 dark:text-zinc-300 select-none">
                    <Clock size={13} className="text-slate-400 shrink-0" />
                    <span>Due {format(new Date(deadline), "MMM dd")}</span>
                </div>
            )}

            {/* Secondary Actions Overflow Menu (•••) */}
            <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                    aria-label="More actions"
                    className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800/80 active:scale-95 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 flex items-center justify-center transition-all cursor-pointer"
                >
                    <MoreVertical size={18} strokeWidth={2} />
                </button>

                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -6 }}
                            transition={{ duration: 0.15 }}
                            className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xl p-1.5 z-50 text-xs font-semibold text-slate-700 dark:text-zinc-300 space-y-0.5"
                        >
                            {onOpenDetails && (
                                <button
                                    onClick={() => {
                                        setIsMenuOpen(false);
                                        onOpenDetails();
                                    }}
                                    className="sm:hidden w-full px-3 py-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2.5 transition-colors cursor-pointer"
                                >
                                    <FileText size={14} className="text-indigo-600 dark:text-indigo-400" />
                                    <span>Contract & Project Specs</span>
                                </button>
                            )}

                            <a
                                href="/escrow-agreement"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setIsMenuOpen(false)}
                                className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center justify-between transition-colors cursor-pointer"
                            >
                                <span className="flex items-center gap-2.5">
                                    <ShieldCheck size={14} className="text-emerald-600" />
                                    <span>Escrow Policy</span>
                                </span>
                                <ExternalLink size={12} className="opacity-50" />
                            </a>

                            <div className="h-px bg-slate-100 dark:bg-zinc-800 my-1" />

                            {onRaiseDispute && (
                                <button
                                    onClick={() => {
                                        setIsMenuOpen(false);
                                        onRaiseDispute();
                                    }}
                                    className="w-full px-3 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
                                >
                                    <AlertTriangle size={14} />
                                    <span>{status === 'disputed' ? 'View Dispute Details' : 'Raise Dispute'}</span>
                                </button>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );

    return (
        <header className="fixed top-0 left-0 w-full z-50 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-slate-200/60 dark:border-zinc-800/80 transition-all duration-300 font-plus-jakarta">
            <div className="max-w-[1440px] mx-auto px-3 sm:px-6 md:px-8 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-4">
                {renderLeftContent()}
                {renderRightActions()}
            </div>
        </header>
    );
}

