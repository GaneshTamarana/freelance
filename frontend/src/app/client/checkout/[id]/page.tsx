"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
    ArrowLeft, ShieldCheck, Lock, CheckCircle2, 
    Calendar, FileText, Star, Clock, AlertCircle, 
    Sparkles, Check, ChevronRight, ChevronDown, HelpCircle,
    Building2, Scale, ExternalLink, Loader2, ArrowDown,
    DollarSign, Shield, Info, RefreshCw, AlertTriangle, Layers,
    CheckSquare, UserCheck, Code, Laptop, Send, Briefcase, CreditCard
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { freelanceApi } from "@/lib/freelance-api";
import { getAvatarUrl } from "@/lib/utils";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') return resolve(false);
        if ((window as any).Razorpay) return resolve(true);
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
};

export default function ContractCheckoutPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const { data: session } = useSession();

    const id = params.id as string;
    const checkoutType = searchParams.get("type") === "proposal" ? "proposal" : "order";

    const [isTermsAccepted, setIsTermsAccepted] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [expandedTerms, setExpandedTerms] = useState<Record<string, boolean>>({
        ip: false,
        escrow: false,
        cancellation: false,
        dispute: false
    });
    const [showFeeExplanation, setShowFeeExplanation] = useState(false);

    const toggleTerm = (key: string) => {
        setExpandedTerms(prev => ({ ...prev, [key]: !prev[key] }));
    };

    // Fetch order or proposal data
    const { data: orderData, isLoading: loadingOrder } = useQuery({
        queryKey: ['checkout-item', id, checkoutType],
        queryFn: async () => {
            if (checkoutType === 'proposal') {
                const prop = await freelanceApi.getProposal(id);
                return { type: 'proposal', data: prop };
            } else {
                const order = await freelanceApi.getOrderDetails(id);
                return { type: 'order', data: order };
            }
        },
        enabled: !!id,
    });

    const item = orderData?.data;
    const isProposal = checkoutType === 'proposal';

    // Normalize Data
    const rawBudget = isProposal 
        ? (typeof item?.bidAmount === 'number' ? item.bidAmount : parseFloat(item?.bidAmount || '0'))
        : (typeof item?.totalAmount === 'number' ? item.totalAmount : parseFloat(item?.totalAmount || '0'));

    const basePrice = Math.max(0, rawBudget || 0);
    const platformFee = Math.round(basePrice * 0.05); // 5% Platform Fee
    const taxAmount = Math.round(platformFee * 0.18); // 18% GST on Platform Fee
    const totalAmount = basePrice + platformFee + taxAmount;

    // Freelancer Info
    const freelancer = isProposal ? item?.freelancerId : (item?.sellerId || item?.freelancerId);
    const freelancerName = freelancer?.firstName 
        ? `${freelancer.firstName} ${freelancer.lastName || ''}`.trim() 
        : (freelancer?.name || "Expert Freelancer");
    const freelancerAvatar = getAvatarUrl(freelancer?.avatar, freelancer?._id);
    const freelancerInitials = `${freelancer?.firstName?.[0] || ''}${freelancer?.lastName?.[0] || ''}`.toUpperCase() || 'F';
    const freelancerTitle = freelancer?.professionalHeadline || freelancer?.title || "Specialist Contractor";

    // Project Info
    const projectTitle = isProposal 
        ? (item?.projectId?.title || "Custom Project Contract")
        : (item?.projectTitle || item?.gigId?.title || "Freelance Service Contract");
    
    const packageType = item?.packageType 
        ? `${item.packageType.charAt(0).toUpperCase() + item.packageType.slice(1)} Package`
        : (isProposal ? 'Custom Milestone Contract' : 'Standard Package');
    
    const contractId = `#CON-2026-${(item?.orderId || id || '00124').substring(0, 6).toUpperCase()}`;
    const orderNumber = item?.orderId ? `#${item.orderId}` : `#ORD-${id?.substring(0, 8).toUpperCase()}`;
    const createdDateStr = item?.createdAt 
        ? new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    // Delivery & Revisions
    const deliveryDays = item?.estimatedDays || (item?.deliveryDate ? Math.max(1, Math.ceil((new Date(item.deliveryDate).getTime() - Date.now()) / (1000 * 3600 * 24))) : 3);
    const deadlineDate = item?.deliveryDate 
        ? new Date(item.deliveryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : (() => {
            const d = new Date();
            d.setDate(d.getDate() + (deliveryDays || 3));
            return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        })();

    const revisionsAllowed = item?.revisionsAllowed != null
        ? Number(item.revisionsAllowed) >= 999 
            ? 'Unlimited Revisions' 
            : `${item.revisionsAllowed} Revisions Included`
        : '2 Revisions Included';

    const requirementsText = item?.requirements || item?.requirementsText || item?.coverLetter || "Build and deliver the agreed project specifications according to professional standards.";

    const handlePayment = async () => {
        if (!isTermsAccepted || isProcessing) return;
        setIsProcessing(true);

        try {
            await loadRazorpayScript();

            if (!isProposal) {
                // 1. Order Payment Flow
                const sessionData = await freelanceApi.initializeOrderPayment(id);

                if (sessionData.isMock) {
                    toast.info("Processing test payment (Dev Mode)...");
                    const mockPaymentId = `pay_mock_${Date.now()}`;
                    const mockSignature = "developer_bypass";
                    await freelanceApi.verifyFreelancePayment({
                        razorpay_order_id: sessionData.id,
                        razorpay_payment_id: mockPaymentId,
                        razorpay_signature: mockSignature,
                        orderId: sessionData.id,
                    });
                    toast.success("Payment verified! Project contract is now active.");
                    queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                    queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                    router.push(`/workroom/${id}`);
                    setIsProcessing(false);
                    return;
                }

                const options = {
                    key: sessionData.key_id,
                    amount: sessionData.amount,
                    currency: sessionData.currency || "INR",
                    name: "FreelanceHub",
                    description: `Escrow Funding: ${projectTitle}`,
                    order_id: sessionData.id,
                    handler: async (response: any) => {
                        try {
                            setIsProcessing(true);
                            await freelanceApi.verifyFreelancePayment({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                orderId: sessionData.id,
                            });
                            toast.success("Payment successful! Workroom is now open.");
                            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
                            router.push(`/workroom/${id}`);
                        } catch (e: any) {
                            toast.error(e.response?.data?.message || "Payment verification failed.");
                        } finally {
                            setIsProcessing(false);
                        }
                    },
                    theme: { color: "#673DE6" },
                    modal: {
                        ondismiss: () => {
                            setIsProcessing(false);
                            toast.info("Payment cancelled.");
                        }
                    },
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.open();

            } else {
                // 2. Proposal Payment Flow
                const sessionData = await freelanceApi.initializeProposalPayment({ proposalId: id });

                if (sessionData.isMock) {
                    toast.info("Processing test payment (Dev Mode)...");
                    const mockPaymentId = `pay_mock_${Date.now()}`;
                    const mockSignature = "developer_bypass";
                    const result = await freelanceApi.verifyFreelancePayment({
                        razorpay_order_id: sessionData.id,
                        razorpay_payment_id: mockPaymentId,
                        razorpay_signature: mockSignature,
                        orderId: sessionData.id,
                    });
                    toast.success("Freelancer hired! Escrow safely funded.");
                    queryClient.invalidateQueries({ queryKey: ['client-projects'] });
                    queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                    if (result?.orderId || result?._id) {
                        router.push(`/workroom/${result.orderId || result._id}`);
                    } else {
                        router.push(`/client/orders`);
                    }
                    setIsProcessing(false);
                    return;
                }

                const options = {
                    key: sessionData.key_id,
                    amount: sessionData.amount,
                    currency: sessionData.currency || "INR",
                    name: "FreelanceHub",
                    description: `Hire: ${projectTitle}`,
                    order_id: sessionData.id,
                    config: { display: { defaultBlock: 'card' } },
                    handler: async (response: any) => {
                        try {
                            setIsProcessing(true);
                            const result = await freelanceApi.verifyFreelancePayment({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                orderId: sessionData.id,
                            });
                            toast.success("Freelancer hired! Escrow safely funded.");
                            queryClient.invalidateQueries({ queryKey: ['client-projects'] });
                            queryClient.invalidateQueries({ queryKey: ['client-orders'] });
                            if (result?.orderId || result?._id) {
                                router.push(`/workroom/${result.orderId || result._id}`);
                            } else {
                                router.push(`/client/orders`);
                            }
                        } catch (err: any) {
                            toast.error(err?.response?.data?.message || "Payment verification failed.");
                        } finally {
                            setIsProcessing(false);
                        }
                    },
                    theme: { color: "#673DE6" },
                    modal: {
                        ondismiss: () => {
                            setIsProcessing(false);
                            toast.info("Payment cancelled.");
                        }
                    },
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.open();
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to initialize payment gateway.");
            setIsProcessing(false);
        }
    };

    if (loadingOrder) {
        return (
            <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 flex flex-col items-center justify-center font-plus-jakarta">
                <Loader2 size={36} className="animate-spin text-brand-primary mb-3" />
                <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">Loading contract & escrow details...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 text-[#0A0A0A] dark:text-zinc-50 font-plus-jakarta pb-32">
            <main className="max-w-[1360px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6">
                
                {/* Back Link */}
                <div className="mb-4">
                    <Link
                        href={isProposal ? `/client/projects` : `/client/orders`}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
                    >
                        <ArrowLeft size={16} />
                        <span>Back to {isProposal ? "Projects" : "Orders"}</span>
                    </Link>
                </div>

                {/* Clean Minimal Page Header */}
                <div className="pb-5 border-b border-slate-200/80 dark:border-zinc-800 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                            Contract Review & Escrow Funding
                        </h1>
                        <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
                            Review agreed deliverables, IP transfer clauses, and fund escrow to activate workroom.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-brand-primary-light border border-brand-primary/20 dark:border-brand-primary/30 shadow-2xs">
                            <ShieldCheck size={14} className="text-brand-primary dark:text-brand-primary-light" />
                            <span>100% Escrow Protected</span>
                        </span>
                    </div>
                </div>

                {/* Contract Lifecycle Stepper / Timeline */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs mb-8">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                            Contract Lifecycle
                        </span>
                        <span className="text-xs font-bold text-brand-primary dark:text-brand-primary-light flex items-center gap-1">
                            <span>Step 2 of 5: Escrow Funding</span>
                        </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                        {[
                            { step: "1", title: "Terms Agreed", status: "completed", desc: "Proposal / Order Accepted" },
                            { step: "2", title: "Fund Escrow", status: "active", desc: "You are here" },
                            { step: "3", title: "Work Begins", status: "upcoming", desc: "Freelancer develops work" },
                            { step: "4", title: "Client Review", status: "upcoming", desc: "3-day inspection window" },
                            { step: "5", title: "Escrow Release", status: "upcoming", desc: "Final payout & IP transfer" },
                        ].map((item, idx) => (
                            <div 
                                key={idx} 
                                className={`p-2.5 rounded-xl border transition-all text-left ${
                                    item.status === 'active' 
                                        ? 'bg-brand-primary/10 dark:bg-brand-primary/20 border-brand-primary/30 dark:border-brand-primary/40 ring-2 ring-brand-primary/20' 
                                        : item.status === 'completed'
                                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40'
                                        : 'bg-slate-50/50 dark:bg-zinc-950/30 border-slate-200/50 dark:border-zinc-800/60 opacity-70'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-1 mb-1">
                                    <span className={`text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center ${
                                        item.status === 'active'
                                            ? 'bg-brand-primary text-white'
                                            : item.status === 'completed'
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                                    }`}>
                                        {item.status === 'completed' ? '✓' : item.step}
                                    </span>
                                    <span className={`text-[9px] font-bold uppercase tracking-wider ${
                                        item.status === 'active' ? 'text-brand-primary dark:text-brand-primary-light' : 'text-slate-400 dark:text-zinc-500'
                                    }`}>
                                        {item.status === 'active' ? 'Current' : item.status === 'completed' ? 'Done' : 'Pending'}
                                    </span>
                                </div>
                                <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">{item.title}</h4>
                                <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 2-Column Master Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    
                    {/* ── LEFT COLUMN (67% - 8 Cols): Contract Clauses & Specifications ── */}
                    <div className="lg:col-span-8 space-y-6">
                        
                        {/* 1. Contract Summary Metadata Card */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3.5">
                                <div className="flex items-center gap-2">
                                    <Scale size={18} className="text-brand-primary" />
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                                        Contract Master Summary
                                    </h3>
                                </div>
                                <span className="text-xs font-mono font-bold text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 px-2.5 py-1 rounded-md border border-brand-primary/20 dark:border-brand-primary/30">
                                    {contractId}
                                </span>
                            </div>

                            {/* Metadata Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                <div className="p-2.5 bg-slate-50 dark:bg-zinc-950/50 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contract Type</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 mt-0.5 block">{isProposal ? "Project Bid Contract" : "Gig Service Order"}</span>
                                </div>
                                <div className="p-2.5 bg-slate-50 dark:bg-zinc-950/50 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Payment Model</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 mt-0.5 block">Fixed Escrow</span>
                                </div>
                                <div className="p-2.5 bg-slate-50 dark:bg-zinc-950/50 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contract Date</span>
                                    <span className="font-bold text-slate-800 dark:text-zinc-200 mt-0.5 block">{createdDateStr}</span>
                                </div>
                                <div className="p-2.5 bg-slate-50 dark:bg-zinc-950/50 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Escrow Status</span>
                                    <span className="font-bold text-amber-600 dark:text-amber-400 mt-0.5 block flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                        <span>Awaiting Funding</span>
                                    </span>
                                </div>
                            </div>

                            {/* Parties Snapshot */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100 dark:border-zinc-800">
                                {/* Client Side */}
                                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block mb-2">
                                        Client (First Party)
                                    </span>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-brand-primary text-white font-bold text-sm flex items-center justify-center shadow-xs">
                                            {session?.user?.name?.[0]?.toUpperCase() || 'C'}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                                                {session?.user?.name || "Client"}
                                            </h4>
                                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                                                {session?.user?.email || "Verified Platform Client"}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Freelancer Side */}
                                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/60 dark:border-zinc-800">
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block mb-2">
                                        Contractor / Freelancer (Second Party)
                                    </span>
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 dark:bg-zinc-800 flex items-center justify-center border border-slate-200 dark:border-zinc-700">
                                                {freelancer?.avatar ? (
                                                    <img src={freelancerAvatar} alt={freelancerName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-sm flex items-center justify-center">
                                                        {freelancerInitials}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-900" />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                                                {freelancerName}
                                            </h4>
                                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                                                {freelancerTitle}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Explicit Scope of Work & Requirements */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                    <FileText size={17} className="text-slate-500" />
                                    <span>Explicit Scope of Work</span>
                                </h3>
                                <span className="text-[11px] font-bold text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 px-2.5 py-0.5 rounded-full border border-brand-primary/20 dark:border-brand-primary/30">
                                    {packageType}
                                </span>
                            </div>

                            <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-950/50 border border-slate-200/60 dark:border-zinc-800 space-y-3">
                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Service Contract Title</span>
                                    <h4 className="text-base font-bold text-slate-900 dark:text-zinc-100 mt-0.5">{projectTitle}</h4>
                                </div>

                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Agreed Scope Description & Requirements</span>
                                    <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-zinc-300 leading-relaxed mt-1 whitespace-pre-line">
                                        {requirementsText}
                                    </p>
                                </div>
                            </div>

                            {/* Deliverables Checklist */}
                            <div className="space-y-2 pt-1">
                                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 block">
                                    Standard Included Contract Deliverables:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    {[
                                        "Full functional deliverables per agreed brief",
                                        "High-resolution production assets & exports",
                                        "Complete source files & documentation repository",
                                        "Deployment & installation guidance if requested"
                                    ].map((del, i) => (
                                        <div key={i} className="flex items-center gap-2 p-2 bg-slate-50/70 dark:bg-zinc-950/40 rounded-lg border border-slate-200/50 dark:border-zinc-800">
                                            <Check size={14} className="text-emerald-600 shrink-0 stroke-[2.5]" />
                                            <span className="font-medium text-slate-700 dark:text-zinc-300">{del}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* 3. Deliverables & Acceptance Criteria */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                <CheckSquare size={17} className="text-emerald-600" />
                                <span>Deliverables & Acceptance Criteria</span>
                            </h3>

                            <div className="overflow-hidden border border-slate-200/70 dark:border-zinc-800 rounded-xl">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 dark:bg-zinc-950/60 border-b border-slate-200/70 dark:border-zinc-800">
                                        <tr>
                                            <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Deliverable Stage</th>
                                            <th className="p-3 font-bold text-slate-600 dark:text-zinc-400">Acceptance Standard</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                        <tr>
                                            <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">Final Deliverable Submission</td>
                                            <td className="p-3 text-slate-600 dark:text-zinc-400">Submitted directly in Workroom with preview files, code, or documentation.</td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">Client Acceptance Period</td>
                                            <td className="p-3 text-slate-600 dark:text-zinc-400">
                                                <span className="font-bold text-brand-primary dark:text-brand-primary-light">3 Business Days</span> to review, test, or request revisions.
                                            </td>
                                        </tr>
                                        <tr>
                                            <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">Auto-Approval Rule</td>
                                            <td className="p-3 text-slate-600 dark:text-zinc-400">If no dispute or revision is filed within 3 days after delivery, escrow automatically releases to protect freelancer timelines.</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* 4. Revisions & Scope Creep Prevention Policy */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                    <RefreshCw size={17} className="text-amber-600" />
                                    <span>Revisions & Change Requests Policy</span>
                                </h3>
                                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200/60 dark:border-amber-900/40">
                                    {revisionsAllowed}
                                </span>
                            </div>

                            <div className="space-y-2.5 text-xs text-slate-600 dark:text-zinc-400">
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/60 dark:border-zinc-800 flex items-start gap-2.5">
                                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                                    <div>
                                        <span className="font-bold text-slate-800 dark:text-zinc-200 block">What is covered in a revision:</span>
                                        <p className="mt-0.5 leading-relaxed">Design tweaks, content adjustments, bug fixes, color refinements, and alignment improvements within the originally agreed scope.</p>
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 flex items-start gap-2.5 text-amber-900 dark:text-amber-300">
                                    <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <span className="font-bold block">Scope Creep Protection:</span>
                                        <p className="mt-0.5 leading-relaxed text-amber-800 dark:text-amber-300/90">A revision request cannot introduce brand new features or major structural pivots not agreed in the original brief. New requirements must be funded as a new milestone.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 5. Legal Terms & Conditions Accordion */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                <Building2 size={17} className="text-slate-500" />
                                <span>Comprehensive Contract Terms</span>
                            </h3>

                            <div className="space-y-2.5">
                                {/* Clause: IP & Ownership (Nuanced) */}
                                <div className="border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden">
                                    <button 
                                        onClick={() => toggleTerm('ip')}
                                        className="w-full px-4 py-3 bg-slate-50/80 dark:bg-zinc-950/60 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                            Clause 4.0 • Intellectual Property & Work Ownership
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${expandedTerms.ip ? 'rotate-180' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {expandedTerms.ip && (
                                            <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="p-4 bg-white dark:bg-zinc-900 text-xs text-slate-600 dark:text-zinc-400 space-y-2 border-t border-slate-100 dark:border-zinc-800 leading-relaxed"
                                            >
                                                <p><strong className="text-slate-800 dark:text-zinc-200">4.1 Client-Owned Deliverables:</strong> All custom work specifically developed and created for this contract is exclusively and irrevocably assigned to the Client upon 100% release of escrow funds.</p>
                                                <p><strong className="text-slate-800 dark:text-zinc-200">4.2 Pre-Existing Materials:</strong> Freelancer's pre-existing frameworks, developer tools, libraries, templates, and know-how remain the property of the Freelancer with a perpetual royalty-free license to the Client for project use.</p>
                                                <p><strong className="text-slate-800 dark:text-zinc-200">4.3 Third-Party & Open Source:</strong> Any third-party libraries, fonts, or APIs used remain subject to their respective open-source licenses.</p>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                {/* Clause: Escrow & Disbursal */}
                                <div className="border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden">
                                    <button 
                                        onClick={() => toggleTerm('escrow')}
                                        className="w-full px-4 py-3 bg-slate-50/80 dark:bg-zinc-950/60 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                            Clause 5.0 • Escrow Custody & Payout Schedule
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${expandedTerms.escrow ? 'rotate-180' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {expandedTerms.escrow && (
                                            <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="p-4 bg-white dark:bg-zinc-900 text-xs text-slate-600 dark:text-zinc-400 space-y-2 border-t border-slate-100 dark:border-zinc-800 leading-relaxed"
                                            >
                                                <p>Funds are deposited into FreelanceHub's secure banking escrow and are not immediately disbursed to the Freelancer. Funds will only be transferred to the Freelancer once the Client explicitly reviews and approves the deliverable in the Workroom, or after the 3-day acceptance window lapses without dispute.</p>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                {/* Clause: Cancellation & Refund */}
                                <div className="border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden">
                                    <button 
                                        onClick={() => toggleTerm('cancellation')}
                                        className="w-full px-4 py-3 bg-slate-50/80 dark:bg-zinc-950/60 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                            Clause 6.0 • Cancellation & Refund Policy
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${expandedTerms.cancellation ? 'rotate-180' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {expandedTerms.cancellation && (
                                            <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="p-4 bg-white dark:bg-zinc-900 text-xs text-slate-600 dark:text-zinc-400 space-y-2 border-t border-slate-100 dark:border-zinc-800 leading-relaxed"
                                            >
                                                <p>• <strong>Before Work Begins:</strong> If the contract is mutually cancelled before development starts, the client is eligible for a 100% escrow refund.</p>
                                                <p>• <strong>After Work Begins:</strong> In the event of non-performance or irreconcilable differences, the dispute mediator determines fair refund allocation based on completed deliverables.</p>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                {/* Clause: Dispute Resolution */}
                                <div className="border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden">
                                    <button 
                                        onClick={() => toggleTerm('dispute')}
                                        className="w-full px-4 py-3 bg-slate-50/80 dark:bg-zinc-950/60 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                                            Clause 7.0 • Platform Mediation & Dispute Guarantee
                                        </span>
                                        <ChevronDown size={16} className={`text-slate-400 transition-transform ${expandedTerms.dispute ? 'rotate-180' : ''}`} />
                                    </button>
                                    <AnimatePresence>
                                        {expandedTerms.dispute && (
                                            <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="p-4 bg-white dark:bg-zinc-900 text-xs text-slate-600 dark:text-zinc-400 space-y-2 border-t border-slate-100 dark:border-zinc-800 leading-relaxed"
                                            >
                                                <p>Both parties agree to submit unresolved disagreements to FreelanceHub's Dispute Center. Escrow funds will remain safely locked during mediation until an amicable resolution is reached or arbitrated.</p>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>

                        {/* 6. Pre-Payment Checklist & Legally Binding Agreement */}
                        <div className="p-5 rounded-2xl bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/20 dark:border-brand-primary/30 space-y-4 text-left">
                            <div className="flex items-center gap-2 text-brand-primary dark:text-brand-primary-light">
                                <ShieldCheck size={18} className="text-brand-primary" />
                                <h4 className="text-xs sm:text-sm font-bold">Important Pre-Flight Checklist Before Funding:</h4>
                            </div>

                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-zinc-300">
                                <li className="flex items-center gap-1.5">
                                    <Check size={13} className="text-brand-primary" />
                                    <span>Scope & deliverables confirmed</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <Check size={13} className="text-brand-primary" />
                                    <span>Delivery deadline ({deadlineDate}) acknowledged</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <Check size={13} className="text-brand-primary" />
                                    <span>{revisionsAllowed} understood</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <Check size={13} className="text-brand-primary" />
                                    <span>3-day acceptance window noted</span>
                                </li>
                            </ul>

                            <div className="h-px bg-brand-primary/20 dark:bg-brand-primary/30 w-full" />

                            <label className="flex items-start gap-3 cursor-pointer select-none group">
                                <input 
                                    type="checkbox"
                                    checked={isTermsAccepted}
                                    onChange={(e) => setIsTermsAccepted(e.target.checked)}
                                    className="w-5 h-5 rounded border-slate-300 dark:border-zinc-700 text-brand-primary focus:ring-brand-primary cursor-pointer mt-0.5 shrink-0 transition-all"
                                />
                                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-zinc-200 group-hover:text-slate-900 dark:group-hover:text-zinc-100 leading-relaxed transition-colors">
                                    I have reviewed the contract scope, deliverables schedule, IP transfer clauses, cancellation terms, and 3-day acceptance criteria. I authorize FreelanceHub to fund ₹{totalAmount.toLocaleString('en-IN')} into escrow.
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* ── RIGHT COLUMN (33% - 4 Cols): Sticky Invoice & Escrow Flow Summary ── */}
                    <div className="lg:col-span-4 sticky top-6 space-y-5">
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-sm space-y-5">
                            
                            {/* Card Heading */}
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                                    <CreditCard size={17} className="text-slate-500" />
                                    <span>Escrow Funding Invoice</span>
                                </h3>
                                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                                    No Hidden Fees
                                </span>
                            </div>

                            {/* Itemized Invoice Lines */}
                            <div className="space-y-3 text-xs sm:text-sm">
                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <span>Project / Service Amount</span>
                                    <span className="font-bold text-slate-900 dark:text-zinc-100">₹{basePrice.toLocaleString('en-IN')}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <div className="flex items-center gap-1">
                                        <span>Platform Escrow Fee (5%)</span>
                                        <button 
                                            onClick={() => setShowFeeExplanation(!showFeeExplanation)}
                                            className="text-slate-400 hover:text-brand-primary transition-colors"
                                            title="What does this fee cover?"
                                        >
                                            <HelpCircle size={12} />
                                        </button>
                                    </div>
                                    <span className="font-bold text-slate-900 dark:text-zinc-100">+ ₹{platformFee.toLocaleString('en-IN')}</span>
                                </div>

                                {showFeeExplanation && (
                                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-950 text-[11px] text-slate-500 dark:text-zinc-400 leading-normal border border-slate-150 dark:border-zinc-800">
                                        The 5% platform fee covers 100% bank escrow hold, 24/7 dispute mediation, and verified workroom storage.
                                    </div>
                                )}

                                <div className="flex justify-between items-center text-slate-600 dark:text-zinc-400 font-medium">
                                    <span>Taxes (GST 18%)</span>
                                    <span className="font-medium text-slate-600 dark:text-zinc-300">+ ₹{taxAmount.toLocaleString('en-IN')}</span>
                                </div>
                            </div>

                            <div className="h-px bg-slate-200/80 dark:bg-zinc-800 w-full" />

                            {/* Total Escrow Due */}
                            <div className="flex justify-between items-end pt-0.5">
                                <div className="text-left">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block leading-none">
                                        Total Escrow to Fund
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium mt-0.5 block">
                                        Charged securely via Razorpay
                                    </span>
                                </div>
                                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-zinc-50 tracking-tight leading-none">
                                    ₹{totalAmount.toLocaleString('en-IN')}
                                </span>
                            </div>

                            {/* Primary Action Button */}
                            <button
                                type="button"
                                onClick={handlePayment}
                                disabled={!isTermsAccepted || isProcessing}
                                className="w-full h-12 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm sm:text-base shadow-md shadow-brand-primary/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        <span>Opening Razorpay Gateway...</span>
                                    </>
                                ) : (
                                    <>
                                        <Lock size={16} />
                                        <span>Pay & Fund Escrow — ₹{totalAmount.toLocaleString('en-IN')}</span>
                                    </>
                                )}
                            </button>

                            {/* Clear Post-Payment Expectation */}
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 text-center leading-relaxed">
                                <strong>What happens after payment:</strong> Funds are deposited in secure escrow and the Workroom is activated immediately for work to begin.
                            </p>
                        </div>

                        {/* Visual Escrow Journey Card */}
                        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-sm space-y-3.5 text-left">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                                <ShieldCheck size={16} className="text-emerald-600" />
                                <span>Where Does Your Money Go?</span>
                            </h4>

                            <div className="space-y-2 text-[11px] text-slate-600 dark:text-zinc-400">
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-[10px] shrink-0">1</span>
                                    <span>You pay <strong>₹{totalAmount.toLocaleString('en-IN')}</strong> via Razorpay.</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-[10px] shrink-0">2</span>
                                    <span>Funds remain locked in <strong>FreelanceHub Escrow</strong>.</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-[10px] shrink-0">3</span>
                                    <span>Freelancer finishes & delivers work.</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 font-bold flex items-center justify-center text-[10px] shrink-0">4</span>
                                    <span>You review & approve $\rightarrow$ <strong>Escrow released</strong>.</span>
                                </div>
                            </div>
                        </div>

                        {/* Trust Badges */}
                        <div className="text-center space-y-2 pt-1">
                            <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-400">
                                <Lock size={12} />
                                <span>256-Bit Bank-Grade SSL Encryption</span>
                            </div>
                            <p className="text-[10px] text-slate-400 font-medium">
                                Supports UPI (GPay / PhonePe / Paytm), Credit & Debit Cards, NetBanking
                            </p>
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
}
