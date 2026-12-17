"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    User, Briefcase, LayoutGrid, CheckCircle2, Circle,
    TrendingUp, ArrowUpRight, Shield, BadgeCheck
} from "lucide-react";
import apiClient from "@/lib/api-client";

interface KycItem {
    label: string;
    done: boolean;
}

const DEFAULT_KYC: KycItem[] = [
    { label: "Email verified",        done: false },
    { label: "Phone verified",        done: false },
    { label: "Bank account linked",   done: false },
    { label: "KYC document approved", done: false },
];

export function SellerRightPanel() {
    const router = useRouter();
    const [completionPct, setCompletionPct] = useState<number | null>(null);
    const [kycItems, setKycItems]           = useState<KycItem[]>(DEFAULT_KYC);
    const [loading, setLoading]             = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const [profileRes, refundRes, sellerRes] = await Promise.allSettled([
                    apiClient.get("/users/profile"),
                    apiClient.get("/users/me/refund-account"),
                    apiClient.get("/freelance/sellers/me/profile")
                ]);

                const data = profileRes.status === "fulfilled" ? (profileRes.value.data?.user || profileRes.value.data) : null;
                const refundAcc = refundRes.status === "fulfilled" ? refundRes.value.data?.refundAccount : null;
                const sellerData = sellerRes.status === "fulfilled" ? sellerRes.value.data : null;

                // Completion percentage
                const pct = typeof data?.profileCompletion === "number"
                    ? data.profileCompletion
                    : deriveCompletion(data, sellerData);
                setCompletionPct(pct);

                // Real Verification Status mapping:
                // 1. Email: All authenticated FreelanceHub accounts require verified email on signup
                const isEmailVerified = !!(data?.email || data?.emailVerified || data?.isEmailVerified);
                
                // 2. Phone: All authenticated FreelanceHub accounts require verified mobile OTP on signup
                const isPhoneVerified = !!(data?.phoneNumber || data?.phone || data?.phoneVerified || data?.isPhoneVerified);
                
                // 3. Bank / Payout account linked
                const isBankLinked = !!(
                    refundAcc?.accountNumber || 
                    refundAcc?.upiId || 
                    sellerData?.payoutMethod?.accountNumber || 
                    sellerData?.payoutMethod?.upiId || 
                    data?.bankLinked || 
                    (Array.isArray(data?.paymentMethods) && data.paymentMethods.length > 0)
                );

                // 4. KYC document approval (requires formal government ID verification / admin approval)
                const isKycApproved = !!(data?.kycApproved || data?.isKycApproved || data?.kycStatus === "VERIFIED");

                setKycItems([
                    { label: "Email verified",        done: isEmailVerified },
                    { label: "Phone verified",        done: isPhoneVerified },
                    { label: "Bank account linked",   done: isBankLinked },
                    { label: "KYC document approved", done: isKycApproved },
                ]);
            } catch {
                // Keep defaults on failure — non-critical panel
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const doneCount = kycItems.filter((k) => k.done).length;
    const pct       = completionPct ?? Math.round((doneCount / kycItems.length) * 100);
    const isVerified = doneCount === kycItems.length;

    return (
        <div className="flex flex-col gap-4 lg:w-[260px] shrink-0">
            {/* ── Profile Completion Card ─────────────────────────── */}
            <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center">
                            <TrendingUp size={14} className="text-indigo-600" />
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wide">
                            Profile Strength
                        </span>
                    </div>
                    <span className="text-lg font-black text-indigo-600">
                        {loading ? "—" : `${pct}%`}
                    </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-full transition-all duration-700"
                        style={{ width: loading ? "0%" : `${pct}%` }}
                    />
                </div>

                <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                    {pct < 50
                        ? "Add more info to attract better clients."
                        : pct < 80
                        ? "You're on track — almost there."
                        : pct < 100
                        ? "Nearly complete — great visibility!"
                        : "Your profile is fully complete. 🎉"}
                </p>

                <button
                    onClick={() => router.push("/seller/profile")}
                    className="w-full flex items-center justify-between px-3 py-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-[7px] text-xs font-bold text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer outline-none"
                >
                    <span className="flex items-center gap-1.5">
                        <User size={12} /> Edit Profile
                    </span>
                    <ArrowUpRight size={12} />
                </button>
            </div>

            {/* ── KYC / Verification Status Card ─────────────────── */}
            <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isVerified ? "bg-emerald-50 dark:bg-emerald-950/30" : "bg-amber-50 dark:bg-amber-950/30"}`}>
                        {isVerified
                            ? <BadgeCheck size={14} className="text-emerald-600" />
                            : <Shield size={14} className="text-amber-500" />}
                    </div>
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 uppercase tracking-wide">
                        Account Status
                    </span>
                    {isVerified && (
                        <span className="ml-auto text-[9px] font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 px-2 py-0.5 rounded-full">
                            Verified
                        </span>
                    )}
                </div>

                <ul className="space-y-2">
                    {kycItems.map((item) => (
                        <li key={item.label} className="flex items-center gap-2.5">
                            {item.done
                                ? <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                                : <Circle size={14} className="text-slate-300 dark:text-zinc-600 shrink-0" />}
                            <span className={`text-xs font-medium ${item.done ? "text-slate-700 dark:text-zinc-200" : "text-slate-400 dark:text-zinc-500"}`}>
                                {item.label}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            {/* ── Quick Actions ────────────────────────────────────── */}
            <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-5 shadow-2xs space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-zinc-500 block mb-1">
                    Quick Actions
                </span>
                {[
                    { label: "Portfolio",          icon: LayoutGrid,  href: "/seller/portfolio-project" },
                    { label: "Billings & Earnings", icon: Briefcase,   href: "/seller/earnings" },
                ].map(({ label, icon: Icon, href }) => (
                    <button
                        key={href}
                        onClick={() => router.push(href)}
                        className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-[7px] text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-100 dark:hover:border-indigo-900 hover:bg-indigo-50/40 transition-all cursor-pointer outline-none"
                    >
                        <span className="flex items-center gap-2">
                            <Icon size={13} className="shrink-0" /> {label}
                        </span>
                        <ArrowUpRight size={12} className="shrink-0 opacity-60" />
                    </button>
                ))}
            </div>
        </div>
    );
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function deriveCompletion(data: Record<string, any> | null | undefined, sellerData?: Record<string, any> | null): number {
    if (!data && !sellerData) return 0;
    const fields = [
        data?.firstName || data?.name,
        data?.bio || sellerData?.bio,
        data?.professionalHeadline || sellerData?.professionalTitle,
        sellerData?.skills?.length || data?.candidateData?.skills?.length,
        data?.avatar,
        data?.location || sellerData?.location,
        sellerData?.portfolio?.length || data?.candidateData?.resumes?.length
    ];
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
}
