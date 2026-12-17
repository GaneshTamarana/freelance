"use client";

import React, { useState, useEffect, useMemo } from "react";
import { 
    X, Check, ShieldCheck, Calendar, Clock, 
    Briefcase, Package, Loader2, Sparkles, AlertCircle,
    ArrowRight, DollarSign, Layers, Info
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";
import apiClient from "@/lib/api-client";
import { isContactInfoBlocked } from "@/utils/messageModeration";

interface DirectHireModalProps {
    isOpen: boolean;
    onClose: () => void;
    sellerId: string;
    sellerName: string;
    sellerAvatar?: string;
    sellerTitle?: string;
    gigs: any[];
}

export default function DirectHireModal({
    isOpen,
    onClose,
    sellerId,
    sellerName,
    sellerAvatar,
    sellerTitle = "Freelance Expert",
    gigs = [],
}: DirectHireModalProps) {
    const router = useRouter();
    const { data: session, status } = useSession();

    const hasGigs = gigs && gigs.length > 0;
    const [activeTab, setActiveTab] = useState<"gig" | "custom">(hasGigs ? "gig" : "custom");

    // Gig Request State
    const [selectedGigId, setSelectedGigId] = useState<string>("");
    const [selectedPackage, setSelectedPackage] = useState<"basic" | "standard" | "premium">("basic");
    const [gigRequirements, setGigRequirements] = useState("");
    const [gigProjectTitle, setGigProjectTitle] = useState("");
    const [gigDeadline, setGigDeadline] = useState("");

    // Custom Project Brief State
    const [customTitle, setCustomTitle] = useState("");
    const [customCategory, setCustomCategory] = useState("Web Development");
    const [customRequirements, setCustomRequirements] = useState("");
    const [customBudget, setCustomBudget] = useState("");
    const [customDeadline, setCustomDeadline] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);

    // Sync selected gig when gigs change or modal opens
    useEffect(() => {
        if (hasGigs && (!selectedGigId || !gigs.some((g: any) => (g._id || g.id) === selectedGigId))) {
            const firstGig = gigs[0];
            const firstId = firstGig._id || firstGig.id;
            setSelectedGigId(firstId);
            setGigProjectTitle(firstGig.title || "");
            
            // Set default deadline to today + 7 days
            const defDate = new Date();
            defDate.setDate(defDate.getDate() + (firstGig.basicPackage?.deliveryDays || 5));
            setGigDeadline(defDate.toISOString().split("T")[0]);
        }
    }, [hasGigs, gigs, selectedGigId, isOpen]);

    // Active gig details
    const activeGig = useMemo(() => {
        if (!hasGigs) return null;
        return gigs.find((g: any) => (g._id || g.id) === selectedGigId) || gigs[0];
    }, [gigs, selectedGigId, hasGigs]);

    // Active package details
    const activePackageDetails = useMemo(() => {
        if (!activeGig) return null;
        const pkgs = activeGig.packages || {
            basic: activeGig.basicPackage,
            standard: activeGig.standardPackage,
            premium: activeGig.premiumPackage
        };
        return pkgs?.[selectedPackage] || activeGig.basicPackage || null;
    }, [activeGig, selectedPackage]);

    // Update default deadline when package changes
    useEffect(() => {
        if (activePackageDetails?.deliveryDays) {
            const date = new Date();
            date.setDate(date.getDate() + Number(activePackageDetails.deliveryDays));
            setGigDeadline(date.toISOString().split("T")[0]);
        }
    }, [activePackageDetails]);

    // Lock scroll when open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    // Form submission handlers
    const handleSubmitGigOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (status !== "authenticated") {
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
            toast.error("For your security, sharing off-platform contact information (emails, phone numbers, WhatsApp, Telegram, or external links) is not allowed before contract initiation.");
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

            toast.success(`Order request sent to ${sellerName}! You can track it in your Orders.`, {
                duration: 5000,
            });

            onClose();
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

        if (status !== "authenticated") {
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
            toast.error("For your security, sharing off-platform contact information (emails, phone numbers, WhatsApp, Telegram, or external links) is not allowed before contract initiation.");
            return;
        }

        try {
            setIsSubmitting(true);

            // 1. Create or retrieve conversation
            const res = await apiClient.post("/conversations", {
                type: "general_chat",
                participantIds: [sellerId],
                subject: `Direct Hire Inquiry: ${customTitle.trim()}`,
                role: "client",
                sellerUserId: sellerId,
            });

            const conv = res.data?.data || res.data;
            const conversationId = conv?._id || conv?.id;

            if (!conversationId) {
                throw new Error("Could not initialize conversation.");
            }

            // 2. Format formal structured project brief message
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

            toast.success(`Project brief sent to ${sellerName}! Check your messages to finalize terms.`, {
                duration: 5000,
            });

            onClose();
            router.push("/client/messages");
        } catch (err: any) {
            console.error("Failed to send custom project brief:", err);
            toast.error(err?.response?.data?.message || "Failed to send project brief.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider block mb-1.5";
    const inputClass = "w-full h-10 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
                    />

                    {/* Modal Card */}
                    <motion.div
                        initial={{ scale: 0.96, opacity: 0, y: 12 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.96, opacity: 0, y: 12 }}
                        transition={{ type: "spring", duration: 0.3 }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-2xl z-10 overflow-hidden font-plus-jakarta"
                    >
                        {/* ── Modal Header ── */}
                        <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 dark:border-zinc-800 shrink-0">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3.5 min-w-0">
                                    {sellerAvatar ? (
                                        <img
                                            src={sellerAvatar}
                                            alt={sellerName}
                                            className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-xs shrink-0"
                                        />
                                    ) : (
                                        <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-lg shrink-0">
                                            {sellerName[0]?.toUpperCase() || "S"}
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 truncate tracking-tight">
                                                Hire {sellerName}
                                            </h3>
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full shrink-0">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                Available
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium truncate mt-0.5">
                                            {sellerTitle}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={onClose}
                                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                    aria-label="Close modal"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Dual Path Selector Tabs */}
                            <div className="flex items-center gap-2 mt-5 p-1 bg-slate-100 dark:bg-zinc-800/80 rounded-lg">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("gig")}
                                    disabled={!hasGigs}
                                    className={`flex-1 h-9 px-3 rounded-md text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                        activeTab === "gig"
                                            ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs"
                                            : "text-slate-600 dark:text-zinc-400 hover:text-slate-900"
                                    }`}
                                >
                                    <Package size={14} />
                                    <span>Select a Service ({gigs.length})</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab("custom")}
                                    className={`flex-1 h-9 px-3 rounded-md text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        activeTab === "custom"
                                            ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs"
                                            : "text-slate-600 dark:text-zinc-400 hover:text-slate-900"
                                    }`}
                                >
                                    <Briefcase size={14} />
                                    <span>Custom Project Brief</span>
                                </button>
                            </div>
                        </div>

                        {/* ── Modal Body (Scrollable) ── */}
                        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                            {activeTab === "gig" && hasGigs ? (
                                <form id="gig-hire-form" onSubmit={handleSubmitGigOrder} className="space-y-4">
                                    {/* 1. Gig Carousel / Picker if multiple */}
                                    {gigs.length > 1 && (
                                        <div>
                                            <label className={labelClass}>Choose Service</label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {gigs.map((gig: any) => {
                                                    const gigId = gig._id || gig.id;
                                                    const isSelected = gigId === selectedGigId;
                                                    const thumb = gig.images?.[0] || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=200&q=80";
                                                    return (
                                                        <div
                                                            key={gigId}
                                                            onClick={() => {
                                                                setSelectedGigId(gigId);
                                                                setGigProjectTitle(gig.title || "");
                                                            }}
                                                            className={`p-2.5 rounded-lg border flex items-center gap-3 cursor-pointer transition-all ${
                                                                isSelected
                                                                    ? "border-blue-600 bg-blue-50/40 dark:bg-blue-950/20 dark:border-blue-500 shadow-xs"
                                                                    : "border-slate-200 dark:border-zinc-800 hover:border-slate-300"
                                                            }`}
                                                        >
                                                            <img
                                                                src={thumb}
                                                                alt={gig.title}
                                                                className="w-11 h-11 rounded-md object-cover shrink-0"
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 line-clamp-1">
                                                                    {gig.title}
                                                                </p>
                                                                <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                                                                    From ₹{gig.basicPackage?.price || gig.startingPrice || 500}
                                                                </span>
                                                            </div>
                                                            {isSelected && <Check size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* 2. Package Tier Selector */}
                                    <div>
                                        <label className={labelClass}>Select Package Tier</label>
                                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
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
                                                const days = pkg?.deliveryDays ? `${pkg.deliveryDays}d Delivery` : "3d Delivery";

                                                return (
                                                    <div
                                                        key={tier}
                                                        onClick={() => setSelectedPackage(tier)}
                                                        className={`p-3 rounded-xl border text-center cursor-pointer transition-all flex flex-col justify-between ${
                                                            isSelected
                                                                ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-500 ring-2 ring-blue-500/20"
                                                                : "border-slate-200 dark:border-zinc-800 hover:border-slate-300"
                                                        }`}
                                                    >
                                                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                                            {tier}
                                                        </span>
                                                        <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 my-1 font-mono">
                                                            {price}
                                                        </span>
                                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                                                            {days}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* 3. Project Title */}
                                    <div>
                                        <label className={labelClass}>Order / Project Title</label>
                                        <input
                                            type="text"
                                            className={inputClass}
                                            value={gigProjectTitle}
                                            onChange={(e) => setGigProjectTitle(e.target.value)}
                                            placeholder="e.g. Website Redesign for Startup"
                                            required
                                        />
                                    </div>

                                    {/* 4. Requirements & SOW */}
                                    <div>
                                        <label className={labelClass}>Scope of Work & Requirements</label>
                                        <textarea
                                            rows={3}
                                            className={`${inputClass} min-h-[90px] resize-none leading-relaxed`}
                                            value={gigRequirements}
                                            onChange={(e) => setGigRequirements(e.target.value)}
                                            placeholder="Provide your specific instructions, deliverables, reference links, and guidelines for this order..."
                                            required
                                        />
                                        <p className="text-[11px] text-slate-400 mt-1">
                                            This brief will be frozen into Section 1.0 of your official FreelanceHub Statement of Work.
                                        </p>
                                    </div>

                                    {/* 5. Target Deadline */}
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
                                </form>
                            ) : (
                                <form id="custom-hire-form" onSubmit={handleSubmitCustomBrief} className="space-y-4">
                                    <div className="bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 rounded-xl p-3.5 flex items-start gap-3">
                                        <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                        <p className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed font-medium">
                                            Need something unique? Send a custom project brief to <strong>{sellerName}</strong>. You can discuss details in chat, after which the freelancer will generate a frozen contract offer for your escrow approval.
                                        </p>
                                    </div>

                                    {/* Project Title & Category */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className={labelClass}>Project Title</label>
                                            <input
                                                type="text"
                                                className={inputClass}
                                                value={customTitle}
                                                onChange={(e) => setCustomTitle(e.target.value)}
                                                placeholder="e.g. Mobile App MVP Development"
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

                                    {/* Scope of Work */}
                                    <div>
                                        <label className={labelClass}>Detailed Project Scope & Deliverables</label>
                                        <textarea
                                            rows={4}
                                            className={`${inputClass} min-h-[100px] resize-none leading-relaxed`}
                                            value={customRequirements}
                                            onChange={(e) => setCustomRequirements(e.target.value)}
                                            placeholder="Detail the features, technologies, user flows, and deliverables you require..."
                                            required
                                        />
                                    </div>

                                    {/* Estimated Budget & Deadline */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className={labelClass}>Target Budget (₹ INR)</label>
                                            <div className="relative">
                                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                                                    ₹
                                                </span>
                                                <input
                                                    type="number"
                                                    className={`${inputClass} pl-8 font-mono`}
                                                    value={customBudget}
                                                    onChange={(e) => setCustomBudget(e.target.value)}
                                                    placeholder="e.g. 15000"
                                                    min="500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className={labelClass}>Expected Deadline</label>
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

                            {/* Escrow Guarantee Box */}
                            <div className="rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-zinc-400">
                                <div className="flex items-center gap-2.5">
                                    <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                                    <div>
                                        <span className="font-bold text-slate-800 dark:text-zinc-200 block">
                                            FreelanceHub Escrow & Legal Protection
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                                            Funds are safely locked in escrow and only released upon your delivery approval.
                                        </span>
                                    </div>
                                </div>
                                <span className="text-caption font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-1 rounded shrink-0">
                                    72h Inspection
                                </span>
                            </div>
                        </div>

                        {/* ── Modal Footer ── */}
                        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="w-full sm:w-auto h-10 px-4 rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form={activeTab === "gig" ? "gig-hire-form" : "custom-hire-form"}
                                disabled={isSubmitting}
                                className="w-full sm:w-auto h-10 px-6 rounded-md bg-blue-600 hover:bg-blue-700 active:scale-98 text-xs sm:text-sm font-bold text-white shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Sending Request...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{activeTab === "gig" ? "Send Order Request" : "Send Project Brief"}</span>
                                        <ArrowRight size={15} />
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
