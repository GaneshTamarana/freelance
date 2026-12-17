"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
    ArrowLeft, ShieldCheck, Check, Package, Briefcase, 
    Calendar, Clock, DollarSign, Sparkles, Loader2, ArrowRight,
    MessageSquare, AlertCircle, CheckCircle2, User, Star
} from "lucide-react";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import apiClient from "@/lib/api-client";
import { freelanceApi } from "@/lib/freelance-api";
import { isContactInfoBlocked } from "@/utils/messageModeration";
import { toast } from "sonner";

export default function HireSellerPage() {
    const params = useParams();
    const router = useRouter();
    const { data: session, status: authStatus } = useSession();

    const sellerId = params.id as string;

    const [seller, setSeller] = useState<any>(null);
    const [userData, setUserData] = useState<any>(null);
    const [gigs, setGigs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const searchParams = useSearchParams();
    const queryTitle = searchParams.get("title") || "";
    const queryBudget = searchParams.get("budget") || "";
    const queryScope = searchParams.get("sow") || searchParams.get("scope") || "";
    const queryCategory = searchParams.get("category") || "Web Development";
    const queryDays = searchParams.get("deadlineDays");

    const [activeTab, setActiveTab] = useState<"gig" | "custom">(queryBudget || queryTitle || queryScope ? "custom" : "gig");

    // Gig Order Request Form State
    const [selectedGigId, setSelectedGigId] = useState<string>("");
    const [selectedPackage, setSelectedPackage] = useState<"basic" | "standard" | "premium">("basic");
    const [gigRequirements, setGigRequirements] = useState("");
    const [gigProjectTitle, setGigProjectTitle] = useState("");
    const [gigDeadline, setGigDeadline] = useState("");

    // Custom Project Brief Form State
    const [customTitle, setCustomTitle] = useState(queryTitle);
    const [customCategory, setCustomCategory] = useState(queryCategory);
    const [customRequirements, setCustomRequirements] = useState(queryScope);
    const [customBudget, setCustomBudget] = useState(queryBudget);
    const [customDeadline, setCustomDeadline] = useState(() => {
        if (queryDays) {
            const d = new Date();
            d.setDate(d.getDate() + Number(queryDays));
            return d.toISOString().split("T")[0];
        }
        return "";
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch seller details and gigs
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                let sellerProfile = await freelanceApi.getSellerProfile(sellerId);
                let userObj: any = null;

                const userRes = await apiClient.get(`/users/${sellerId}`).then(res => res.data).catch(() => null);
                if (userRes) {
                    userObj = userRes;
                    const resolvedId = userRes._id || userRes.id;
                    if (!sellerProfile && resolvedId) {
                        sellerProfile = await freelanceApi.getSellerProfile(resolvedId);
                    }
                }

                // Fetch seller gigs
                const resolvedUserId = userObj?._id || userObj?.id || sellerId;
                const [gigsA, gigsB] = await Promise.all([
                    apiClient.get(`/freelance/sellers/${resolvedUserId}/gigs`).then(res => res.data).catch(() => []),
                    apiClient.get(`/gigs/sellers/${resolvedUserId}/gigs`).then(res => res.data).catch(() => [])
                ]);

                const resolvedGigs = Array.isArray(gigsA) && gigsA.length > 0 
                    ? gigsA 
                    : Array.isArray(gigsB) && gigsB.length > 0 
                        ? gigsB 
                        : (sellerProfile?.gigs || []);

                setSeller(sellerProfile);
                setUserData(userObj);
                setGigs(resolvedGigs);

                if (queryBudget || queryTitle || queryScope) {
                    setActiveTab("custom");
                } else if (resolvedGigs.length > 0) {
                    setActiveTab("gig");
                    const firstGig = resolvedGigs[0];
                    const firstId = firstGig._id || firstGig.id;
                    setSelectedGigId(firstId);
                    setGigProjectTitle(firstGig.title || "");

                    const defDate = new Date();
                    defDate.setDate(defDate.getDate() + (firstGig.basicPackage?.deliveryDays || 5));
                    setGigDeadline(defDate.toISOString().split("T")[0]);
                } else {
                    setActiveTab("custom");
                }
            } catch (err) {
                console.error("Failed to load seller hire data:", err);
            } finally {
                setLoading(false);
            }
        };

        if (sellerId) {
            fetchData();
        }
    }, [sellerId]);

    const sellerName = userData?.name || (typeof seller?.userId === "object" && seller?.userId?.name) || seller?.professionalTitle || "Freelance Expert";
    const sellerAvatar = userData?.avatar || (typeof seller?.userId === "object" && (seller?.userId?.avatar || (seller?.userId as any)?.image)) || seller?.avatar;
    const sellerTitle = seller?.professionalTitle || userData?.professionalTitle || "Professional Freelancer";

    const hasGigs = gigs && gigs.length > 0;

    const activeGig = useMemo(() => {
        if (!hasGigs) return null;
        return gigs.find((g: any) => (g._id || g.id) === selectedGigId) || gigs[0];
    }, [gigs, selectedGigId, hasGigs]);

    const activePackageDetails = useMemo(() => {
        if (!activeGig) return null;
        const pkgs = activeGig.packages || {
            basic: activeGig.basicPackage,
            standard: activeGig.standardPackage,
            premium: activeGig.premiumPackage
        };
        return pkgs?.[selectedPackage] || activeGig.basicPackage || null;
    }, [activeGig, selectedPackage]);

    useEffect(() => {
        if (activePackageDetails?.deliveryDays) {
            const date = new Date();
            date.setDate(date.getDate() + Number(activePackageDetails.deliveryDays));
            setGigDeadline(date.toISOString().split("T")[0]);
        }
    }, [activePackageDetails]);

    const handleSelectGig = (gig: any) => {
        const id = gig._id || gig.id;
        setSelectedGigId(id);
        setGigProjectTitle(gig.title || "");
        const pkgs = gig.packages || { basic: gig.basicPackage, standard: gig.standardPackage, premium: gig.premiumPackage };
        const pkg = pkgs?.[selectedPackage] || gig.basicPackage;
        if (pkg?.deliveryDays) {
            const date = new Date();
            date.setDate(date.getDate() + Number(pkg.deliveryDays));
            setGigDeadline(date.toISOString().split("T")[0]);
        }
    };

    const handleSubmitGigOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (authStatus !== "authenticated") {
            toast.error("Please log in to hire this freelancer.");
            router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
            return;
        }

        if (!selectedGigId) {
            toast.error("Please select a service gig.");
            return;
        }

        if (!gigRequirements.trim()) {
            toast.error("Please provide your project requirements and scope of work.");
            return;
        }

        if (isContactInfoBlocked(gigRequirements)) {
            toast.error("For your security, sharing off-platform contact details (phone numbers, emails, WhatsApp, Telegram, or external links) is not allowed before contract initiation.");
            return;
        }

        if (!gigDeadline) {
            toast.error("Please specify a target delivery deadline.");
            return;
        }

        const deadlineDate = new Date(gigDeadline);
        if (deadlineDate <= new Date()) {
            toast.error("The delivery deadline must be a future date.");
            return;
        }

        try {
            setIsSubmitting(true);

            const payload = {
                gigId: selectedGigId,
                packageType: selectedPackage,
                requirements: gigRequirements.trim(),
                projectTitle: gigProjectTitle.trim() || activeGig?.title || "Custom Freelance Order",
                clientDeadline: deadlineDate.toISOString(),
            };

            await freelanceApi.requestOrder(payload);

            toast.success(`Order request sent to ${sellerName}! You can track it in your Orders dashboard.`, {
                duration: 5000,
            });

            router.push("/client/orders");
        } catch (err: any) {
            console.error("Order request failed:", err);
            const msg = err?.response?.data?.message || err?.message || "Failed to send order request. Please try again.";
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmitCustomBrief = async (e: React.FormEvent) => {
        e.preventDefault();

        if (authStatus !== "authenticated") {
            toast.error("Please log in to hire this freelancer.");
            router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
            return;
        }

        if (!customTitle.trim()) {
            toast.error("Please provide a project title.");
            return;
        }

        if (!customRequirements.trim()) {
            toast.error("Please describe your project scope and requirements.");
            return;
        }

        if (isContactInfoBlocked(customTitle) || isContactInfoBlocked(customRequirements)) {
            toast.error("For your security, sharing off-platform contact details (phone numbers, emails, WhatsApp, Telegram, or external links) is not allowed before contract initiation.");
            return;
        }

        try {
            setIsSubmitting(true);

            const res = await apiClient.post("/conversations", {
                type: "general_chat",
                participantIds: [sellerId],
                subject: `Direct Hire Inquiry: ${customTitle.trim()}`
            });

            const conv = res.data?.data || res.data;
            const conversationId = conv?._id || conv?.id;

            if (!conversationId) {
                throw new Error("Could not initialize conversation.");
            }

            const formattedMessage = `📋 **[DIRECT HIRE / PROJECT INQUIRY]**
━━━━━━━━━━━━━━━━━━━━━━━━━━
**Project:** ${customTitle.trim()}
**Category:** ${customCategory}
**Budget Target:** ${customBudget.trim() ? `₹${customBudget.trim()}` : "To Be Discussed"}
**Target Deadline:** ${customDeadline || "Flexible"}

**Scope of Work & Deliverables:**
${customRequirements.trim()}
━━━━━━━━━━━━━━━━━━━━━━━━━━
*Sent via FreelanceHub Direct Hire. Please review the brief and send a bound contract offer.*`;

            await apiClient.post("/messages", {
                conversationId,
                content: formattedMessage,
                type: "text",
            });

            toast.success(`Project brief sent to ${sellerName}! You can now discuss terms in Messages.`, {
                duration: 5000,
            });

            router.push("/client/messages");
        } catch (err: any) {
            console.error("Failed to send project brief:", err);
            toast.error(err?.response?.data?.message || "Failed to send project brief.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider block mb-1.5";
    const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans text-slate-900 dark:text-zinc-100">
                <MarketplaceHeader />
                <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[100px] flex flex-col items-center justify-center py-20">
                    <Loader2 size={36} className="animate-spin text-blue-600 mb-3" />
                    <p className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400">
                        Loading freelancer profile & hire options...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F4F6F9] dark:bg-zinc-950 font-plus-jakarta font-sans pb-24 text-slate-900 dark:text-zinc-100">
            <MarketplaceHeader />

            <main className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-[88px]">
                {/* ── Minimal Unboxed Page Header ── */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <Link
                                href={`/profile/seller/${sellerId}`}
                                className="text-body-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Back to Profile</span>
                            </Link>
                            <span className="text-slate-300 dark:text-zinc-700">/</span>
                            <span className="text-body-sm font-semibold text-slate-700 dark:text-zinc-300">
                                Direct Hire
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Hire {sellerName}
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Initiate a contract-backed service order or submit a bespoke project brief.
                        </p>
                    </div>

                    {/* Top Right Mini Seller Badge */}
                    <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-2.5 rounded-xl shadow-2xs">
                        {sellerAvatar ? (
                            <img
                                src={sellerAvatar}
                                alt={sellerName}
                                className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                            />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                                {sellerName[0]?.toUpperCase() || "S"}
                            </div>
                        )}
                        <div className="min-w-0 pr-2">
                            <span className="text-body-sm font-bold text-slate-900 dark:text-zinc-100 block truncate">
                                {sellerName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Available for Hire
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── Main Layout Grid ── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column (8 cols): Primary Form & Flow */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Tab Switcher */}
                        <div className="flex items-center gap-2 p-1.5 bg-slate-200/70 dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800">
                            <button
                                type="button"
                                onClick={() => setActiveTab("gig")}
                                disabled={!hasGigs}
                                className={`flex-1 h-11 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                    activeTab === "gig"
                                        ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm"
                                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                }`}
                            >
                                <Package size={16} />
                                <span>Select a Service Gig {hasGigs ? `(${gigs.length})` : "(0)"}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab("custom")}
                                className={`flex-1 h-11 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                    activeTab === "custom"
                                        ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 shadow-sm"
                                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                                }`}
                            >
                                <Briefcase size={16} />
                                <span>Custom Project Brief</span>
                            </button>
                        </div>

                        {/* TAB 1: Select a Service */}
                        {activeTab === "gig" && hasGigs && (
                            <form id="hire-form" onSubmit={handleSubmitGigOrder} className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xs space-y-6">
                                {/* Step 1: Select Service */}
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h2 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                                            1. Choose a Service
                                        </h2>
                                        <span className="text-caption font-semibold text-slate-400 dark:text-zinc-500">
                                            {gigs.length} available
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {gigs.map((gig: any) => {
                                            const gigId = gig._id || gig.id;
                                            const isSelected = gigId === selectedGigId;
                                            const thumb = gig.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&q=80";
                                            const startingPrice = gig.basicPackage?.price || gig.startingPrice || 500;

                                            return (
                                                <div
                                                    key={gigId}
                                                    onClick={() => handleSelectGig(gig)}
                                                    className={`p-3.5 rounded-xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                                                        isSelected
                                                            ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/20 dark:border-blue-500 ring-2 ring-blue-500/20 shadow-xs"
                                                            : "border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900"
                                                    }`}
                                                >
                                                    <img
                                                        src={thumb}
                                                        alt={gig.title}
                                                        className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-zinc-800"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                                                            {gig.title}
                                                        </p>
                                                        <div className="flex items-center justify-between mt-2">
                                                            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 font-mono">
                                                                From ₹{Number(startingPrice).toLocaleString("en-IN")}
                                                            </span>
                                                            {isSelected && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                                                                    <Check size={12} strokeWidth={3} /> Selected
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <hr className="border-slate-100 dark:border-zinc-800" />

                                {/* Step 2: Package Tiers */}
                                <div>
                                    <h2 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-3">
                                        2. Select Package Tier
                                    </h2>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                        {(["basic", "standard", "premium"] as const).map((tier) => {
                                            const pkgs = activeGig?.packages || {
                                                basic: activeGig?.basicPackage,
                                                standard: activeGig?.standardPackage,
                                                premium: activeGig?.premiumPackage
                                            };
                                            const pkg = pkgs?.[tier];
                                            if (!pkg && tier !== "basic") return null;

                                            const isSelected = selectedPackage === tier;
                                            const price = pkg?.price ? `₹${Number(pkg.price).toLocaleString("en-IN")}` : "Custom";
                                            const days = pkg?.deliveryDays ? `${pkg.deliveryDays} Days Delivery` : "3 Days Delivery";
                                            const revisions = pkg?.revisions ? `${pkg.revisions} Revisions` : "Unlimited Revisions";

                                            return (
                                                <div
                                                    key={tier}
                                                    onClick={() => setSelectedPackage(tier)}
                                                    className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                                                        isSelected
                                                            ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-500 ring-2 ring-blue-500/20 shadow-xs"
                                                            : "border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900"
                                                    }`}
                                                >
                                                    <div>
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                                                {tier} Tier
                                                            </span>
                                                            {isSelected && <Check size={14} className="text-blue-600 dark:text-blue-400" />}
                                                        </div>
                                                        <div className="text-xl font-bold text-slate-900 dark:text-zinc-50 font-mono my-1.5">
                                                            {price}
                                                        </div>
                                                        {pkg?.desc && (
                                                            <p className="text-caption text-slate-500 dark:text-zinc-400 line-clamp-2 mt-1">
                                                                {pkg.desc}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="pt-3 mt-3 border-t border-slate-100 dark:border-zinc-800 space-y-1.5 text-caption font-semibold text-slate-600 dark:text-zinc-300">
                                                        <div className="flex items-center gap-1.5">
                                                            <Clock size={12} className="text-slate-400 shrink-0" />
                                                            <span>{days}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <CheckCircle2 size={12} className="text-slate-400 shrink-0" />
                                                            <span>{revisions}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <hr className="border-slate-100 dark:border-zinc-800" />

                                {/* Step 3: Project Title & SOW */}
                                <div className="space-y-4">
                                    <h2 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                                        3. Order Details & Scope of Work
                                    </h2>

                                    <div>
                                        <label className={labelClass}>Order / Project Title</label>
                                        <input
                                            type="text"
                                            className={inputClass}
                                            value={gigProjectTitle}
                                            onChange={(e) => setGigProjectTitle(e.target.value)}
                                            placeholder="e.g. Modern Web Application Development"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Scope of Work & Buyer Instructions</label>
                                        <textarea
                                            rows={5}
                                            className={`${inputClass} min-h-[120px] resize-none leading-relaxed`}
                                            value={gigRequirements}
                                            onChange={(e) => setGigRequirements(e.target.value)}
                                            placeholder="Specify your deliverables, screens, technical requirements, brand assets, or references for this order..."
                                            required
                                        />
                                        <p className="text-caption text-slate-400 dark:text-zinc-500 mt-1.5">
                                            This statement will be frozen into Section 1.0 of your official contract and canonical SHA-256 seal.
                                        </p>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Target Delivery Deadline</label>
                                        <input
                                            type="date"
                                            className={inputClass}
                                            value={gigDeadline}
                                            min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
                                            onChange={(e) => setGigDeadline(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                            </form>
                        )}

                        {/* TAB 2: Custom Project Brief */}
                        {activeTab === "custom" && (
                            <form id="hire-form" onSubmit={handleSubmitCustomBrief} className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-2xs space-y-6">
                                <div className="bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 rounded-xl p-4 flex items-start gap-3.5">
                                    <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                    <div>
                                        <h4 className="text-body-sm font-bold text-blue-950 dark:text-blue-200">
                                            Submit a Bespoke Project Brief
                                        </h4>
                                        <p className="text-xs text-blue-900/80 dark:text-blue-300 mt-0.5 leading-relaxed font-medium">
                                            Have a customized engagement that does not fit standard packages? Submit your brief to <strong>{sellerName}</strong>. You will be connected in chat to finalize the scope, after which a binding contract offer is generated for your escrow funding.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Project Title</label>
                                        <input
                                            type="text"
                                            className={inputClass}
                                            value={customTitle}
                                            onChange={(e) => setCustomTitle(e.target.value)}
                                            placeholder="e.g. End-to-End Mobile App MVP"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Category</label>
                                        <select
                                            className={inputClass}
                                            value={customCategory}
                                            onChange={(e) => setCustomCategory(e.target.value)}
                                        >
                                            <option value="Web Development">Web Development</option>
                                            <option value="UI/UX Design">UI/UX Design</option>
                                            <option value="Mobile Development">Mobile Development</option>
                                            <option value="AI & Machine Learning">AI & Machine Learning</option>
                                            <option value="DevOps & Cloud">DevOps & Cloud</option>
                                            <option value="Content & Copywriting">Content & Copywriting</option>
                                            <option value="Other">Other Category</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Detailed Scope of Work & Deliverables</label>
                                    <textarea
                                        rows={6}
                                        className={`${inputClass} min-h-[140px] resize-none leading-relaxed`}
                                        value={customRequirements}
                                        onChange={(e) => setCustomRequirements(e.target.value)}
                                        placeholder="Describe the project goals, deliverables, tech stack requirements, reference apps, and key acceptance criteria..."
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Target Budget (₹ INR)</label>
                                        <div className="relative">
                                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400 font-mono">
                                                ₹
                                            </span>
                                            <input
                                                type="number"
                                                className={`${inputClass} pl-8 font-mono`}
                                                value={customBudget}
                                                onChange={(e) => setCustomBudget(e.target.value)}
                                                placeholder="e.g. 25000"
                                                min="500"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Expected Deadline (Optional)</label>
                                        <input
                                            type="date"
                                            className={inputClass}
                                            value={customDeadline}
                                            min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
                                            onChange={(e) => setCustomDeadline(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* Right Column (4 cols): Seller Card, Summary & Escrow Protection */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Freelancer Profile Snapshot */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs">
                            <h3 className="text-caption font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mb-4">
                                Freelancer Snapshot
                            </h3>

                            <div className="flex items-center gap-3.5 mb-4">
                                {sellerAvatar ? (
                                    <img
                                        src={sellerAvatar}
                                        alt={sellerName}
                                        className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                                    />
                                ) : (
                                    <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-bold shrink-0">
                                        {sellerName[0]?.toUpperCase() || "S"}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <h4 className="text-body-reg font-bold text-slate-900 dark:text-zinc-100 truncate">
                                        {sellerName}
                                    </h4>
                                    <p className="text-caption text-slate-500 dark:text-zinc-400 line-clamp-1">
                                        {sellerTitle}
                                    </p>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2 text-caption font-semibold text-slate-600 dark:text-zinc-300">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-400">Response Rate:</span>
                                    <span>99% (within an hour)</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-400">Escrow Clearance:</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">Verified Provider</span>
                                </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800">
                                <Link
                                    href={`/profile/seller/${sellerId}`}
                                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                                >
                                    <span>View Complete Portfolio & Reviews</span>
                                    <ArrowRight size={13} />
                                </Link>
                            </div>
                        </div>

                        {/* Order / Brief Summary Box */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
                            <h3 className="text-caption font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                                Order Overview
                            </h3>

                            {activeTab === "gig" && hasGigs ? (
                                <div className="space-y-2.5 text-body-sm">
                                    <div className="flex justify-between items-start">
                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">Selected Service:</span>
                                        <span className="font-bold text-slate-900 dark:text-zinc-100 max-w-[170px] text-right line-clamp-1">
                                            {activeGig?.title || "Gig Package"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">Tier Package:</span>
                                        <span className="font-bold uppercase text-slate-900 dark:text-zinc-100">
                                            {selectedPackage}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">Delivery:</span>
                                        <span className="font-bold text-slate-900 dark:text-zinc-100">
                                            {activePackageDetails?.deliveryDays ? `${activePackageDetails.deliveryDays} Days` : "3 Days"}
                                        </span>
                                    </div>
                                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-base">
                                        <span className="font-bold text-slate-900 dark:text-zinc-100">Agreed Price:</span>
                                        <span className="text-xl font-bold text-blue-600 dark:text-blue-400 font-mono">
                                            ₹{Number(activePackageDetails?.price || 500).toLocaleString("en-IN")}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2.5 text-body-sm">
                                    <div className="flex justify-between items-start">
                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">Engagement Type:</span>
                                        <span className="font-bold text-slate-900 dark:text-zinc-100">
                                            Custom Contract
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">Category:</span>
                                        <span className="font-bold text-slate-900 dark:text-zinc-100">
                                            {customCategory}
                                        </span>
                                    </div>
                                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-base">
                                        <span className="font-bold text-slate-900 dark:text-zinc-100">Target Budget:</span>
                                        <span className="text-xl font-bold text-blue-600 dark:text-blue-400 font-mono">
                                            {customBudget ? `₹${Number(customBudget).toLocaleString("en-IN")}` : "Negotiable"}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Primary Action Button */}
                            <button
                                type="submit"
                                form="hire-form"
                                disabled={isSubmitting}
                                className="w-full h-12 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-sm font-bold shadow-xs shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        <span>Submitting Request...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{activeTab === "gig" ? "Send Order Request" : "Send Project Brief"}</span>
                                        <ArrowRight size={16} />
                                    </>
                                )}
                            </button>

                            <p className="text-[11px] text-center text-slate-400 leading-tight">
                                You won't be charged yet. Payment is only held in escrow once the order is accepted.
                            </p>
                        </div>

                        {/* FreelanceHub Escrow & Legal Security Box */}
                        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-3.5">
                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-body-sm">
                                <ShieldCheck size={18} />
                                <span>FreelanceHub Escrow & Legal Protection</span>
                            </div>

                            <ul className="space-y-2.5 text-caption text-slate-600 dark:text-zinc-300 font-medium">
                                <li className="flex items-start gap-2">
                                    <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                                    <span><strong>100% Escrow Hold:</strong> Your funds are safely held until you inspect and approve the final deliverables.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                                    <span><strong>Frozen SOW & SHA-256 Seal:</strong> The scope of work is immutable and cryptographically bound to protect both parties.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                                    <span><strong>72-Hour Inspection:</strong> You have a full 72 hours to request revisions or dispute before clearance.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
