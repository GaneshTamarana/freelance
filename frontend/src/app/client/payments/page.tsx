"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
    ArrowLeft, ArrowRight, Shield, Clock, RotateCw, Check, CreditCard,
    Smartphone, Building2, Wallet, Star, ChevronRight, ChevronDown,
    Loader2, CheckCircle2, Lock, MessageSquare, Package,
    Zap, AlertCircle, RefreshCcw, TrendingUp, Landmark,
    Search, Download, Edit2, Trash2, AlertTriangle, Plus,
    History, ArrowUpRight, FileDown, X, User, Hash, ShieldCheck, Maximize2, Send
} from "lucide-react";
import dynamic from "next/dynamic";
import { freelanceApi } from "@/lib/freelance-api";
import { useGig } from "@/hooks/freelance/useGigs";
import { toast } from "sonner";
import { format } from "date-fns";
import { usePaymentSocket } from "@/hooks/freelance/usePaymentSocket";
import PayoutAccountCard from "@/components/payments/PayoutAccountCard";
import type { PayoutAccountData } from "@/components/payments/LinkPayoutAccountModal";
import { DashboardTabs, DashboardTab } from "@/app/seller/analytics/components/DashboardTabs";
import { FreelanceCheckoutSkeleton } from "@/components/skeletons/variants/FreelanceCheckoutSkeleton";
import { ProjectDashboardSkeleton } from "@/components/skeletons/variants/ProjectDashboardSkeleton"
import StatCardWrapper from "@/components/shared/StatCardWrapper";
import { EmptyState } from "@/components/ui/EmptyState";

const DisputeModal = dynamic(() => import("../../workroom/[orderId]/components/dispute/DisputeModal"), { ssr: false });
const LinkPayoutAccountModal = dynamic(() => import("@/components/payments/LinkPayoutAccountModal"), { ssr: false });
const RemovePayoutAccountModal = dynamic(() => import("@/components/payments/RemovePayoutAccountModal"), { ssr: false });
const TransactionPreviewModal = dynamic(() => import("@/components/payments/TransactionPreviewModal"), { ssr: false });

type RefundAccountType = 'upi' | 'bank';
interface RefundAccount {
    accountType: RefundAccountType;
    upiId?: string;
    upi?: string;
    accountNumber?: string;
    ifsc?: string;
    bankName?: string;
    holderName?: string;
}

function ClientPaymentsPageContent() {
    const router = useRouter();
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [disputesLoading, setDisputesLoading] = useState(true);
    const [accountLoading, setAccountLoading] = useState(true);
    const [walletLoading, setWalletLoading] = useState(true);
    const [orders, setOrders] = useState<any[]>([]);
    const [disputes, setDisputes] = useState<any[]>([]);
    const [ledgerTransactions, setLedgerTransactions] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'transactions' | 'refunds'>('transactions');
    const [selectedDetailItem, setSelectedDetailItem] = useState<{ item: any; type: 'transaction' | 'dispute' } | null>(null);

    const handleDownloadReceipt = (item: any, type: 'transaction' | 'dispute' = 'transaction') => {
        const isTx = type === 'transaction';
        const dateFormatted = format(new Date(item.createdAt || Date.now()), 'dd MMMM yyyy');
        const itemId = isTx
            ? (item.orderId?.orderId || item._id?.substring(0, 8).toUpperCase() || "3ED7AF3E")
            : (item.orderId?.orderId?.substring(0, 8).toUpperCase() || "DISPUTE");
        const amountStr = isTx ? `₹${Math.abs(item.amount || 0).toLocaleString()}` : `₹${(item.orderId?.totalAmount || 0).toLocaleString()}`;
        const descStr = isTx ? (item.description || "Escrow Funded Transaction") : (item.orderId?.projectTitle || "Refund Case");
        const statusStr = isTx
            ? (item.isCleared ? "COMPLETED" : "PROCESSING")
            : (item.status?.replace(/_/g, ' ').toUpperCase() || "OPEN");

        const receiptContent = `======================================================
                 FREELANCEHUB PAYMENT RECEIPT
======================================================
Receipt Date:     ${dateFormatted}
Transaction ID:   ${itemId}
Type:             ${isTx ? (item.type || 'PAYMENT').toUpperCase() : 'REFUND CASE'}
Status:           ${statusStr}

DETAILS
------------------------------------------------------
Description:      ${descStr}
Amount:           ${amountStr}
Currency:         INR (₹)
Escrow Status:    Verified & Protected by FreelanceHub Escrow

======================================================
Thank you for using FreelanceHub Platform!
Support: support@freelancehub.com | https://freelancehub.com
======================================================`;

        const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Receipt_${itemId}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success(`Receipt for #${itemId} downloaded successfully!`);
    };
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 8;

    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const [selectedOrderDisplayId, setSelectedOrderDisplayId] = useState("");

    const [refundAccount, setRefundAccount] = useState<RefundAccount | null>(null);
    const [saveAccountLoading, setSaveAccountLoading] = useState(false);
    const [showRefundModal, setShowRefundModal] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showCautionModal, setShowCautionModal] = useState(false);
    const [formType, setFormType] = useState<RefundAccountType>('bank');
    const [formData, setFormData] = useState({
        upiId: '',
        accountNumber: '',
        confirmAccountNumber: '',
        ifsc: '',
        bankName: '',
        holderName: ''
    });

    const fetchData = useCallback(() => {
        setOrdersLoading(true);
        setDisputesLoading(true);
        setAccountLoading(true);
        setWalletLoading(true);

        freelanceApi.getClientOrders()
            .then(res => setOrders(res.data || []))
            .catch(() => { })
            .finally(() => setOrdersLoading(false));

        freelanceApi.getDisputes()
            .then(res => setDisputes(res.data || []))
            .catch(() => { })
            .finally(() => setDisputesLoading(false));

        freelanceApi.getRefundAccount()
            .then(res => setRefundAccount(res.refundAccount ?? null))
            .catch(() => { })
            .finally(() => setAccountLoading(false));

        freelanceApi.getWalletBalance()
            .then(res => setLedgerTransactions(res.transactions || []))
            .catch(() => { })
            .finally(() => setWalletLoading(false));
    }, []);

    usePaymentSocket({
        onPaymentVerified: useCallback(() => {
            fetchData();
            toast.success("Payment verified! Ledger updated.");
        }, [fetchData]),
    });

    useEffect(() => { fetchData(); }, [fetchData]);

    const stats = useMemo(() => ({
        totalSpent: orders.filter(o => o.isPaid).reduce((s, o) => s + (o.totalAmount || 0), 0),
        pendingEscrow: orders.filter(o => o.isPaid && !['completed', 'cancelled'].includes(o.status)).reduce((s, o) => s + (o.totalAmount || 0), 0),
        refundsProcessed: disputes.filter(d => d.status === 'resolved_refund').reduce((s, d) => s + (d.orderId?.totalAmount || 0), 0),
    }), [orders, disputes]);

    const filteredLedger = ledgerTransactions.filter(t =>
        t.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.type?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredDisputes = disputes.filter(d =>
        d.orderId?.projectTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.orderId?.orderId?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalPages = Math.ceil(
        (activeTab === 'transactions' ? filteredLedger.length : filteredDisputes.length) / ITEMS_PER_PAGE
    );

    const paginatedLedger = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredLedger.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredLedger, currentPage]);

    const paginatedDisputes = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredDisputes.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredDisputes, currentPage]);

    useEffect(() => { setCurrentPage(1); }, [searchQuery, activeTab]);

    interface FormErrors {
        holderName?: string;
        bankName?: string;
        ifsc?: string;
        accountNumber?: string;
        confirmAccountNumber?: string;
        upiId?: string;
    }

    const [formErrors, setFormErrors] = useState<FormErrors>({});

    const handleHolderNameChange = (val: string) => {
        let cleaned = val.replace(/[^a-zA-Z\s]/g, '').replace(/\s+/g, ' ');
        if (cleaned.startsWith(' ')) cleaned = cleaned.trimStart();
        if (cleaned.length > 50) cleaned = cleaned.slice(0, 50);

        setFormData(prev => ({ ...prev, holderName: cleaned }));

        if (!cleaned.trim()) {
            setFormErrors(prev => ({ ...prev, holderName: 'Account holder name is required' }));
        } else if (cleaned.trim().length < 3) {
            setFormErrors(prev => ({ ...prev, holderName: 'Only letters allowed (min 3 characters)' }));
        } else {
            setFormErrors(prev => ({ ...prev, holderName: undefined }));
        }
    };

    const handleIfscChange = (val: string) => {
        let cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (cleaned.length > 11) cleaned = cleaned.slice(0, 11);

        setFormData(prev => ({ ...prev, ifsc: cleaned }));

        const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
        if (!cleaned) {
            setFormErrors(prev => ({ ...prev, ifsc: 'IFSC code is required' }));
        } else if (cleaned.length < 11) {
            setFormErrors(prev => ({ ...prev, ifsc: 'IFSC must be exactly 11 characters' }));
        } else if (!ifscRegex.test(cleaned)) {
            setFormErrors(prev => ({ ...prev, ifsc: 'Invalid IFSC format (e.g. HDFC0001234)' }));
        } else {
            setFormErrors(prev => ({ ...prev, ifsc: undefined }));
        }
    };

    const handleAccountNumberChange = (val: string) => {
        let cleaned = val.replace(/\D/g, '');
        if (cleaned.length > 18) cleaned = cleaned.slice(0, 18);

        setFormData(prev => ({ ...prev, accountNumber: cleaned }));

        let err: string | undefined = undefined;
        if (!cleaned) {
            err = 'Account number is required';
        } else if (cleaned.length < 9) {
            err = 'Account number must be 9-18 digits';
        }

        setFormErrors(prev => ({
            ...prev,
            accountNumber: err,
            confirmAccountNumber: prev.confirmAccountNumber && formData.confirmAccountNumber && formData.confirmAccountNumber !== cleaned
                ? 'Account numbers do not match'
                : (formData.confirmAccountNumber && formData.confirmAccountNumber === cleaned ? undefined : prev.confirmAccountNumber)
        }));
    };

    const handleConfirmAccountNumberChange = (val: string) => {
        let cleaned = val.replace(/\D/g, '');
        if (cleaned.length > 18) cleaned = cleaned.slice(0, 18);

        setFormData(prev => ({ ...prev, confirmAccountNumber: cleaned }));

        if (!cleaned) {
            setFormErrors(prev => ({ ...prev, confirmAccountNumber: 'Please confirm account number' }));
        } else if (cleaned !== formData.accountNumber) {
            setFormErrors(prev => ({ ...prev, confirmAccountNumber: 'Account numbers do not match' }));
        } else {
            setFormErrors(prev => ({ ...prev, confirmAccountNumber: undefined }));
        }
    };

    const handleBankNameChange = (val: string) => {
        setFormData(prev => ({ ...prev, bankName: val }));
        if (!val) {
            setFormErrors(prev => ({ ...prev, bankName: 'Please select your bank' }));
        } else {
            setFormErrors(prev => ({ ...prev, bankName: undefined }));
        }
    };

    const handleUpiIdChange = (val: string) => {
        const cleaned = val.trim();
        setFormData(prev => ({ ...prev, upiId: cleaned }));
        const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
        if (!cleaned) {
            setFormErrors(prev => ({ ...prev, upiId: 'UPI ID is required' }));
        } else if (!upiRegex.test(cleaned)) {
            setFormErrors(prev => ({ ...prev, upiId: 'Enter valid UPI ID (e.g. example@okhdfcbank)' }));
        } else {
            setFormErrors(prev => ({ ...prev, upiId: undefined }));
        }
    };

    const validateAllFormFields = (): boolean => {
        const errs: FormErrors = {};
        if (formType === 'bank') {
            const holder = formData.holderName.trim();
            if (!holder) errs.holderName = 'Account holder name is required';
            else if (holder.length < 3) errs.holderName = 'Only letters allowed (min 3 characters)';

            if (!formData.bankName) errs.bankName = 'Please select your bank';

            const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
            if (!formData.ifsc) errs.ifsc = 'IFSC code is required';
            else if (formData.ifsc.length < 11 || !ifscRegex.test(formData.ifsc)) {
                errs.ifsc = 'Invalid IFSC format (e.g. HDFC0001234)';
            }

            if (!formData.accountNumber) errs.accountNumber = 'Account number is required';
            else if (formData.accountNumber.length < 9) errs.accountNumber = 'Account number must be 9-18 digits';

            if (!formData.confirmAccountNumber) errs.confirmAccountNumber = 'Please confirm account number';
            else if (formData.confirmAccountNumber !== formData.accountNumber) {
                errs.confirmAccountNumber = 'Account numbers do not match';
            }
        } else {
            const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
            if (!formData.upiId.trim()) errs.upiId = 'UPI ID is required';
            else if (!upiRegex.test(formData.upiId.trim())) errs.upiId = 'Enter valid UPI ID (e.g. example@okhdfcbank)';
        }

        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSaveAccount = async () => {
        if (!validateAllFormFields()) {
            toast.error('Please fix the errors in the form before saving');
            return;
        }

        setSaveAccountLoading(true);
        try {
            const payload: any = { accountType: formType };
            if (formType === 'upi') {
                payload.upiId = formData.upiId.trim();
                payload.upi = formData.upiId.trim();
                payload.holderName = formData.holderName.trim() || "Primary User";
            } else {
                payload.accountNumber = formData.accountNumber.trim();
                payload.ifsc = formData.ifsc.trim().toUpperCase();
                payload.bankName = formData.bankName.trim();
                payload.holderName = formData.holderName.trim();
            }
            await freelanceApi.saveRefundAccount(payload);
            const fresh = await freelanceApi.getRefundAccount();
            setRefundAccount(fresh.refundAccount ?? payload);
            setShowRefundModal(false);
            setFormErrors({});
            toast.success("Refund account saved successfully!");
        } catch {
            toast.error("Failed to save refund account");
        } finally {
            setSaveAccountLoading(false);
        }
    };

    type RemoveStep = 'idle' | 'otp' | 'checking' | 'cannot-remove' | 'confirm-remove' | 'removed';
    const [removeStep, setRemoveStep] = useState<RemoveStep>('idle');
    const [otpValues, setOtpValues] = useState<string[]>(['', '', '', '', '', '']);
    const [checkProgress, setCheckProgress] = useState(0);
    const [maskedMobile, setMaskedMobile] = useState<string>('+91 ******4528');
    const [resendTimer, setResendTimer] = useState<number>(0);
    const [otpSending, setOtpSending] = useState<boolean>(false);
    const [otpVerifying, setOtpVerifying] = useState<boolean>(false);
    const [otpError, setOtpError] = useState<string | null>(null);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const interval = setInterval(() => setResendTimer(prev => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [resendTimer]);

    const startRemoveFlow = async () => {
        setShowRefundModal(false);
        setShowDeleteConfirm(false);
        setOtpValues(['', '', '', '', '', '']);
        setOtpError(null);
        setRemoveStep('otp');
        setResendTimer(30);

        try {
            const res = await freelanceApi.sendAccountRemovalOtp();
            if (res.maskedPhone) {
                setMaskedMobile(res.maskedPhone);
            }
            toast.success(res.message || "Verification code sent!");
        } catch {
            toast.error("Failed to send verification code. Please try again.");
        }
    };

    const handleResendOtp = async () => {
        if (resendTimer > 0 || otpSending) return;
        setOtpValues(['', '', '', '', '', '']);
        setOtpError(null);
        setOtpSending(true);

        try {
            const res = await freelanceApi.sendAccountRemovalOtp();
            if (res.maskedPhone) {
                setMaskedMobile(res.maskedPhone);
            }
            setResendTimer(30);
            toast.success(res.message || "New 6-digit verification code sent!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to resend code");
        } finally {
            setOtpSending(false);
        }
    };

    const handleVerifyOtp = async () => {
        const code = otpValues.join('');
        if (code.length < 6) {
            setOtpError("Please enter complete 6-digit verification code");
            return;
        }
        setOtpError(null);
        setOtpVerifying(true);

        try {
            await freelanceApi.verifyAccountRemovalOtp(code);
            setCheckProgress(0);
            setRemoveStep('checking');
        } catch (err: any) {
            const errMsg = err.response?.data?.message || "Invalid OTP, please try again";
            setOtpError(errMsg);
        } finally {
            setOtpVerifying(false);
        }
    };

    useEffect(() => {
        if (removeStep === 'checking') {
            const interval = setInterval(() => {
                setCheckProgress((prev) => {
                    if (prev < 4) return prev + 1;
                    clearInterval(interval);
                    return 4;
                });
            }, 400);

            return () => clearInterval(interval);
        }
    }, [removeStep]);

    useEffect(() => {
        if (removeStep === 'checking' && checkProgress === 4) {
            const timer = setTimeout(() => {
                const hasPendingOrders = orders.some(o => o.isPaid && !['completed', 'cancelled'].includes(o.status));
                const hasOpenDisputes = disputes.some(d => d.status === 'open' || d.status === 'under_review');
                const hasPendingActivities = hasPendingOrders || hasOpenDisputes;

                if (hasPendingActivities) {
                    setRemoveStep('cannot-remove');
                } else {
                    setRemoveStep('confirm-remove');
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [removeStep, checkProgress, orders, disputes]);

    const handleFinalRemoveAccount = async () => {
        try {
            await freelanceApi.removeRefundAccount();
            setRefundAccount(null);
            setRemoveStep('removed');
            toast.success("Refund account removed successfully");
        } catch {
            toast.error("Failed to remove refund account");
        }
    };

    const handleRemoveAccount = async () => {
        startRemoveFlow();
    };

    const openEditModal = () => {
        setRemoveStep('idle');
        setFormErrors({});
        if (refundAccount) {
            const isBank = (refundAccount.accountType || (refundAccount as any).type) === 'bank';
            setFormType(isBank ? 'bank' : 'upi');
            setFormData({
                upiId: refundAccount.upiId || (refundAccount as any).upi || '',
                accountNumber: refundAccount.accountNumber || '',
                confirmAccountNumber: refundAccount.accountNumber || '',
                ifsc: refundAccount.ifsc || '',
                bankName: refundAccount.bankName || '',
                holderName: refundAccount.holderName || '',
            });
        } else {
            setFormType('bank');
            setFormData({ upiId: '', accountNumber: '', confirmAccountNumber: '', ifsc: '', bankName: '', holderName: '' });
        }
        setShowDeleteConfirm(false);
        setShowRefundModal(true);
    };

    const openMobileEdit = () => {
        openEditModal();
    };

    const getTransactionIcon = (type: string, amount: number) => {
        if (type.includes('escrow_credit')) return <Shield size={14} className="text-emerald-500" />;
        if (type.includes('escrow_debit')) return <ArrowUpRight size={14} className="text-rose-500" />;
        if (type.includes('refund')) return <RefreshCcw size={14} className="text-brand-primary" />;
        if (type.includes('fee')) return <ArrowUpRight size={14} className="text-amber-500" />;
        return amount > 0 ? <Plus size={14} className="text-emerald-500" /> : <ArrowUpRight size={14} className="text-rose-500" />;
    };

    const getIconBg = (type: string, amount: number) => {
        if (type.includes('escrow_credit')) return 'bg-emerald-50';
        if (type.includes('escrow_debit')) return 'bg-rose-50';
        if (type.includes('refund')) return 'bg-brand-primary/10';
        if (type.includes('fee')) return 'bg-amber-50';
        return amount > 0 ? 'bg-emerald-50' : 'bg-rose-50';
    };

    if (walletLoading || ordersLoading || disputesLoading) {
        return <ProjectDashboardSkeleton />;
    }

    return (
        <div className="w-full overflow-x-hidden">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-6 pb-12 space-y-4">
                {/* Local Header */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.push('/')}
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-700 dark:text-zinc-300"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-heading-h5 font-bold text-slate-900 dark:text-zinc-50">Payments & Refunds</h1>
                        <p className="text-caption text-slate-500 font-medium mt-0.5">Manage your project payments, escrow activity, and linked payout accounts.</p>
                    </div>
                </div>

                {/* Summary stat cards — using shared layout wrapper */}
                <StatCardWrapper>
                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-brand-primary/10 text-brand-primary rounded-xl flex items-center justify-center shrink-0 border border-brand-primary/20">
                                    <Wallet size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">Total Spent</p>
                            </div>
                            <span className="shrink-0 flex items-center gap-1 text-[10px] sm:text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                <TrendingUp size={8} strokeWidth={3} /> +12%
                            </span>
                        </div>
                        <div className="pl-[42.5px]">
                            {ordersLoading ? (
                                <div className="h-7 w-20 bg-slate-200/70 rounded animate-pulse my-0.5" />
                            ) : (
                                <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{stats.totalSpent.toLocaleString()}</p>
                            )}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0 border border-indigo-100/80">
                                    <Shield size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">In Escrow</p>
                            </div>
                            <span className="shrink-0 text-[10px] sm:text-[9px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Secured</span>
                        </div>
                        <div className="pl-[42.5px]">
                            {ordersLoading ? (
                                <div className="h-7 w-16 bg-slate-200/70 rounded animate-pulse my-0.5" />
                            ) : (
                                <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{stats.pendingEscrow.toLocaleString()}</p>
                            )}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center shrink-0 border border-rose-100/80">
                                    <RefreshCcw size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">Total Refunds</p>
                            </div>
                            <span className="shrink-0 text-[10px] sm:text-[9px] font-bold text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Processed</span>
                        </div>
                        <div className="pl-[42.5px]">
                            {disputesLoading ? (
                                <div className="h-7 w-16 bg-slate-200/70 rounded animate-pulse my-0.5" />
                            ) : (
                                <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">₹{stats.refundsProcessed.toLocaleString()}</p>
                            )}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white shadow-xs p-4 flex flex-col justify-between min-h-[96px] min-w-0 hover:border-slate-300 transition-all cursor-default overflow-hidden">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0 border border-emerald-100/80">
                                    <TrendingUp size={16} />
                                </div>
                                <p className="text-overline text-slate-500 font-semibold truncate">Total Activity</p>
                            </div>
                            <span className="shrink-0 text-[10px] sm:text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>
                        </div>
                        <div className="pl-[42.5px]">
                            {walletLoading ? (
                                <div className="h-7 w-10 bg-slate-200/70 rounded animate-pulse my-0.5" />
                            ) : (
                                <p className="text-2xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums block">{ledgerTransactions.length}</p>
                            )}
                        </div>
                    </div>
                </StatCardWrapper>

                {/* ══════════════════════════════════════════════════════
                    SECTION 3 — Main Grid
                    ══════════════════════════════════════════════════════ */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

                    {/* ── Left: Ledger Column ── */}
                    <div className="lg:col-span-8 space-y-4">

                        {/* Unified Card Container for Tabs, Search & Transactions */}
                        <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm p-4 sm:p-5 space-y-4">
                            {/* Integrated Header Toolbar: Tabs on left, Search + Export on right */}
                            <div className="border-b border-slate-200/80 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                {/* Tabs */}
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setActiveTab('transactions')}
                                        className={`relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'transactions'
                                            ? 'bg-brand-primary/10 text-brand-primary border-transparent shadow-2xs'
                                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                                            }`}
                                    >
                                        Transactions
                                    </button>
                                    <button
                                        onClick={() => setActiveTab('refunds')}
                                        className={`relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'refunds'
                                            ? 'bg-brand-primary/10 text-brand-primary border-transparent shadow-2xs'
                                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                                            }`}
                                    >
                                        Refund Cases
                                    </button>
                                </div>

                                {/* Search + Export */}
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1 sm:w-64">
                                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            placeholder="Search transactions..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full h-8.5 bg-slate-50/70 border border-slate-200/70 rounded-xl pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 placeholder:text-slate-400 transition-all"
                                        />
                                    </div>
                                    <button
                                        onClick={() => toast.info("Exporting transaction statement...")}
                                        className="h-8.5 px-3 rounded-xl border border-slate-200/70 bg-white hover:bg-slate-50 flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors shadow-2xs shrink-0"
                                        title="Export Ledger Statement"
                                    >
                                        <FileDown size={13} />
                                        <span>Export</span>
                                    </button>
                                </div>
                            </div>

                            {/* ── Transaction / Dispute Rows ── */}
                            <div className="space-y-2.5 min-w-0">
                                {activeTab === 'transactions' && walletLoading ? (
                                    [1, 2, 3].map(i => (
                                        <div key={i} className="rounded-xl border border-slate-200/70 bg-white p-3.5 sm:px-5 sm:py-3.5 flex items-center justify-between animate-pulse">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-slate-200/70 shrink-0" />
                                                <div className="space-y-1.5">
                                                    <div className="h-3.5 w-36 sm:w-48 bg-slate-200/80 rounded" />
                                                    <div className="h-2.5 w-20 sm:w-28 bg-slate-100 rounded" />
                                                </div>
                                            </div>
                                            <div className="h-5 w-16 bg-slate-200/80 rounded" />
                                        </div>
                                    ))
                                ) : activeTab === 'refunds' && disputesLoading ? (
                                    [1, 2, 3].map(i => (
                                        <div key={i} className="rounded-xl border border-slate-200/70 bg-white p-3.5 sm:px-5 sm:py-3.5 flex items-center justify-between animate-pulse">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-slate-200/70 shrink-0" />
                                                <div className="space-y-1.5">
                                                    <div className="h-3.5 w-36 sm:w-48 bg-slate-200/80 rounded" />
                                                    <div className="h-2.5 w-20 sm:w-28 bg-slate-100 rounded" />
                                                </div>
                                            </div>
                                            <div className="h-5 w-16 bg-slate-200/80 rounded" />
                                        </div>
                                    ))
                                ) : activeTab === 'transactions' && paginatedLedger.length > 0 ? (
                                    paginatedLedger.map((t) => (
                                        <div
                                            key={t._id}
                                            onClick={() => setSelectedDetailItem({ item: t, type: 'transaction' })}
                                            className="rounded-xl border border-slate-200/70 bg-white hover:shadow-md hover:border-brand-primary/40 transition-all duration-200 group cursor-pointer min-w-0 overflow-hidden"
                                        >
                                            {/* Mobile Transaction Card */}
                                            <div className="sm:hidden px-3.5 py-3">
                                                <div className="flex items-start justify-between gap-3 mb-3">
                                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${getIconBg(t.type, t.amount)}`}>
                                                            {getTransactionIcon(t.type, t.amount)}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[13px] sm:text-[12px] font-semibold text-slate-900 leading-snug line-clamp-2">{t.description}</p>
                                                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                                                <span className="rounded-full px-2.5 py-0.5 text-[10px] sm:text-[9px] font-semibold bg-slate-100 text-slate-600">
                                                                    {t.type?.replace(/_/g, ' ')}
                                                                </span>
                                                                {t.isCleared
                                                                    ? <span className="rounded-full px-2.5 py-0.5 text-[10px] sm:text-[9px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                                                                        <CheckCircle2 size={9} /> Settled
                                                                    </span>
                                                                    : <span className="rounded-full px-2.5 py-0.5 text-[10px] sm:text-[9px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1">
                                                                        <Clock size={9} /> Processing
                                                                    </span>
                                                                }
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-col items-end shrink-0">
                                                        <span className={`text-[18px] sm:text-[17px] font-extrabold tracking-tight font-mono tabular-nums ${t.amount > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                                                            {t.amount > 0 ? '+' : ''}₹{Math.abs(t.amount).toLocaleString()}
                                                        </span>
                                                        <span className={`text-[10px] sm:text-[9px] font-semibold mt-1 rounded-full px-2 py-0.5 border ${t.amount > 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'}`}>
                                                            {t.amount > 0 ? 'Credit' : 'Debit'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                                                    <p className="text-[11px] sm:text-[10px] font-medium text-slate-400 min-w-0 truncate">
                                                        {format(new Date(t.createdAt), 'dd MMM yyyy')}
                                                        <span className="mx-1.5 text-slate-200">·</span>
                                                        <span className="font-mono">ID {t._id?.substring(0, 8).toUpperCase()}</span>
                                                    </p>
                                                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setSelectedDetailItem({ item: t, type: 'transaction' }); }}
                                                            className="w-6 h-6 rounded-md text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 flex items-center justify-center transition-all cursor-pointer"
                                                            title="View Details"
                                                        >
                                                            <Maximize2 size={12} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDownloadReceipt(t, 'transaction'); }}
                                                            className="w-6 h-6 rounded-md text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 flex items-center justify-center transition-all cursor-pointer"
                                                            title="Download Receipt"
                                                        >
                                                            <Download size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Desktop Transaction Row: 4-zone layout */}
                                            <div className="hidden sm:flex items-center gap-5 px-5 py-3.5">
                                                {/* Zone 1: Date + ID */}
                                                <div className="w-[150px] shrink-0">
                                                    <p className="text-[13px] font-semibold text-slate-900">{format(new Date(t.createdAt), 'dd MMM yyyy')}</p>
                                                    <p className="text-[10px] text-slate-400 tracking-wide font-mono">ID: {t._id?.substring(0, 8).toUpperCase()}</p>
                                                </div>
                                                {/* Zone 2: Transaction Details */}
                                                <div className="flex-1 flex items-center gap-4 min-w-0">
                                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getIconBg(t.type, t.amount)}`}>
                                                        {getTransactionIcon(t.type, t.amount)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[12px] font-semibold text-slate-900 truncate">{t.description}</p>
                                                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                            <span className="rounded-full px-2.5 py-0.5 text-[9px] font-semibold bg-slate-100 text-slate-600">
                                                                {t.type?.replace(/_/g, ' ')}
                                                            </span>
                                                            {t.isCleared
                                                                ? <span className="rounded-full px-2.5 py-0.5 text-[9px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 flex items-center gap-1"><CheckCircle2 size={9} /> Settled</span>
                                                                : <span className="rounded-full px-2.5 py-0.5 text-[9px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1"><Clock size={9} /> Processing</span>
                                                            }
                                                        </div>
                                                    </div>
                                                </div>
                                                {/* Zone 3: Amount & Actions */}
                                                <div className="min-w-[140px] flex flex-col items-end justify-center">
                                                    <span className={`text-[9px] font-semibold rounded-full px-2 py-0.5 mb-1 border ${t.amount > 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'}`}>
                                                        {t.amount > 0 ? 'Credit' : 'Debit'}
                                                    </span>
                                                    <span className={`text-[17px] sm:text-[18px] font-extrabold tracking-tight font-mono tabular-nums ${t.amount > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                                                        {t.amount > 0 ? '+' : ''}₹{Math.abs(t.amount).toLocaleString()}
                                                    </span>
                                                    <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setSelectedDetailItem({ item: t, type: 'transaction' }); }}
                                                            className="w-6 h-6 rounded-md text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 flex items-center justify-center transition-all cursor-pointer"
                                                            title="View Details"
                                                        >
                                                            <Maximize2 size={13} />
                                                        </button>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDownloadReceipt(t, 'transaction'); }}
                                                            className="w-6 h-6 rounded-md text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 flex items-center justify-center transition-all cursor-pointer"
                                                            title="Download Receipt"
                                                        >
                                                            <Download size={13} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : activeTab === 'refunds' && paginatedDisputes.length > 0 ? (
                                    paginatedDisputes.map(d => (
                                        <div
                                            key={d._id}
                                            className="rounded-xl border border-slate-200/70 bg-white hover:shadow-md hover:border-slate-300 transition-all duration-200 group min-w-0 overflow-hidden"
                                        >
                                            {/* Mobile Dispute Card */}
                                            <div className="sm:hidden px-3.5 py-3">
                                                <div className="flex items-start justify-between gap-3 mb-3">
                                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                                        <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center shrink-0 mt-0.5">
                                                            <RefreshCcw size={13} className="text-rose-500" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[13px] sm:text-[12px] font-semibold text-slate-900 leading-snug">{d.orderId?.projectTitle || "Refund Request"}</p>
                                                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                                                <span className="rounded-full px-2.5 py-0.5 text-[10px] sm:text-[9px] font-semibold bg-slate-100 text-slate-600">Refund Case</span>
                                                                <span className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-[9px] font-semibold ${d.status?.includes('resolved') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                                                                    }`}>
                                                                    {d.status?.replace(/_/g, ' ') || 'Open'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <span className={`text-[18px] sm:text-[17px] font-extrabold tracking-tight shrink-0 ${d.status?.includes('resolved') ? 'text-emerald-600' : 'text-slate-900'}`}>
                                                        ₹{(d.orderId?.totalAmount || 0).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 gap-2">
                                                    <p className="text-[11px] sm:text-[10px] font-medium text-slate-400 min-w-0 truncate">
                                                        {format(new Date(d.createdAt), 'dd MMM yyyy')}
                                                        <span className="mx-1.5 text-slate-200">·</span>
                                                        <span className="font-mono">ID {d.orderId?.orderId?.substring(0, 8).toUpperCase()}</span>
                                                    </p>
                                                    <button
                                                        onClick={() => router.push(`/workroom/${d.orderId?._id}`)}
                                                        className="w-6 h-6 rounded-md text-slate-300 hover:text-brand-primary hover:bg-brand-primary/10 flex items-center justify-center transition-all"
                                                    >
                                                        <History size={12} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Desktop Dispute Row */}
                                            <div className="hidden sm:flex items-center gap-5 px-5 py-3.5">
                                                <div className="w-[150px] shrink-0">
                                                    <p className="text-[13px] font-semibold text-slate-900">{format(new Date(d.createdAt), 'dd MMM yyyy')}</p>
                                                    <p className="text-[10px] text-slate-400 tracking-wide font-mono">ID: {d.orderId?.orderId?.substring(0, 8).toUpperCase()}</p>
                                                </div>
                                                <div className="flex-1 flex items-center gap-4 min-w-0">
                                                    <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center shrink-0">
                                                        <RefreshCcw size={13} className="text-rose-500" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-[12px] font-semibold text-slate-900 truncate">{d.orderId?.projectTitle || "Refund Request"}</p>
                                                        <div className="flex items-center gap-2 mt-1.5">
                                                            <span className="rounded-full px-2.5 py-0.5 text-[9px] font-semibold bg-slate-100 text-slate-600">Refund Case</span>
                                                            <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-semibold ${d.status?.includes('resolved') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                                                                }`}>
                                                                {d.status?.replace(/_/g, ' ') || 'Open'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="min-w-[140px] flex flex-col items-end justify-center">
                                                    <span className={`text-[17px] sm:text-[18px] font-extrabold tracking-tight ${d.status?.includes('resolved') ? 'text-emerald-600' : 'text-slate-900'}`}>
                                                        ₹{(d.orderId?.totalAmount || 0).toLocaleString()}
                                                    </span>
                                                    <button
                                                        onClick={() => router.push(`/workroom/${d.orderId?._id}`)}
                                                        className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-brand-primary transition-colors opacity-0 group-hover:opacity-100"
                                                    >
                                                        <History size={10} /> View Case
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <EmptyState
                                        icon={Wallet}
                                        title="No transactions found"
                                        description="When you make a payment or process a refund, it will appear here."
                                        className="py-12"
                                    />
                                )}

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-center gap-1.5 mt-5">
                                        <button
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        >
                                            <ArrowLeft size={13} />
                                        </button>
                                        <div className="flex items-center gap-1">
                                            {[...Array(totalPages)].map((_, i) => {
                                                const pageNum = i + 1;
                                                if (
                                                    pageNum === 1 ||
                                                    pageNum === totalPages ||
                                                    (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                                ) {
                                                    return (
                                                        <button
                                                            key={pageNum}
                                                            onClick={() => setCurrentPage(pageNum)}
                                                            className={`w-8 h-8 rounded-lg text-[12px] font-bold transition-all ${currentPage === pageNum
                                                                ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/25'
                                                                : 'bg-white border border-slate-200/70 text-slate-500 hover:text-slate-900 shadow-sm'
                                                                }`}
                                                        >
                                                            {pageNum}
                                                        </button>
                                                    );
                                                } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                                                    return <span key={pageNum} className="text-slate-300 text-xs px-0.5">...</span>;
                                                }
                                                return null;
                                            })}
                                        </div>
                                        <button
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            disabled={currentPage === totalPages}
                                            className="w-8 h-8 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        >
                                            <ArrowRight size={13} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ── Right: Payout Account Card Component ── */}
                    <div className="lg:col-span-4">
                        <PayoutAccountCard
                            account={refundAccount}
                            onAccountUpdated={(updated) => setRefundAccount(updated)}
                            userType="client"
                            pendingOrders={orders}
                            disputes={disputes}
                        />
                    </div>
                </div>

                {/* Dispute Modal */}
                <AnimatePresence>
                    {selectedOrderId && (
                        <DisputeModal orderId={selectedOrderId} orderDisplayId={selectedOrderDisplayId} onClose={() => setSelectedOrderId(null)} />
                    )}
                </AnimatePresence>

                {/* Caution / Safety Info Modal */}
                <AnimatePresence>
                    {showCautionModal && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.92, y: 20 }}
                                className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 to-amber-600" />
                                <button onClick={() => setShowCautionModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors">
                                    <X size={16} />
                                </button>
                                <div className="flex items-center gap-3 mb-5">
                                    <div className="w-10 h-10 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center border border-amber-100">
                                        <Shield size={18} />
                                    </div>
                                    <h2 className="text-[15px] font-bold text-slate-900">Refund Safety &amp; Rules</h2>
                                </div>
                                <div className="space-y-4">
                                    {[
                                        { icon: <CheckCircle2 size={14} className="text-emerald-500" />, title: 'Accuracy Check', desc: 'Ensure your UPI ID or Bank details are 100% accurate. FreelanceHub is not responsible for funds sent to incorrect accounts provided by you.' },
                                        { icon: <Clock size={14} className="text-brand-primary" />, title: 'Processing Time', desc: 'Refunds are typically processed within 24 hours, but can take up to 3–5 business days to reflect in your bank statement.' },
                                        { icon: <AlertTriangle size={14} className="text-rose-500" />, title: 'Irreversible Action', desc: 'Once a refund is initiated to the stored account, it cannot be reversed. Always keep your primary refund account up to date.' },
                                    ].map(item => (
                                        <div key={item.title} className="flex gap-3.5">
                                            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 mt-0.5 border border-slate-100">{item.icon}</div>
                                            <div>
                                                <p className="text-[12px] font-bold text-slate-900 mb-0.5">{item.title}</p>
                                                <p className="text-[11px] font-medium text-slate-500 leading-normal">{item.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={() => setShowCautionModal(false)}
                                    className="w-full mt-5 h-10 rounded-xl bg-slate-900 text-white text-[12px] font-bold hover:bg-slate-800 transition-all shadow-sm active:scale-[0.98]"
                                >
                                    I Understand
                                </button>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                <TransactionPreviewModal
                    isOpen={!!selectedDetailItem}
                    onClose={() => setSelectedDetailItem(null)}
                    transaction={selectedDetailItem?.item || null}
                    type={selectedDetailItem?.type || 'transaction'}
                    payoutAccount={refundAccount}
                />
            </div>
        </div>
    );
}

const SERVICE_FEE_PERCENT = 0.10;
type CheckoutStep = "review" | "requirements" | "confirm" | "success";

function parsePrice(price: string): number {
    return parseInt(price.replace(/[^\d]/g, ""), 10) || 0;
}

function FreelanceCheckoutInner() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const serviceId = searchParams.get("serviceId") || "";
    const packageKey = (searchParams.get("package") || "basic") as "basic" | "standard" | "premium";

    // Resolve gig + selected package from the API
    const { data: gig, isLoading: loadingGig } = useGig(serviceId);

    // Map backend gig packages
    const getPackageData = (gig: any, key: string) => {
        if (!gig) return null;
        if (key === 'basic') return gig.basicPackage || gig.pricing?.basic || { price: gig.startingPrice || 450, title: "Basic Package", delivery: "3 days", deliveryDays: 3, revisions: 1, features: ["Core deliverable"] };
        if (key === 'standard') return gig.standardPackage || gig.pricing?.standard || gig.basicPackage || gig.pricing?.basic || { price: (gig.startingPrice || 450) * 1.5, title: "Standard Package", delivery: "5 days", deliveryDays: 5, revisions: 2, features: ["Standard deliverable", "Source files"] };
        if (key === 'premium') return gig.premiumPackage || gig.pricing?.premium || gig.standardPackage || gig.pricing?.standard || gig.basicPackage || gig.pricing?.basic || { price: (gig.startingPrice || 450) * 2, title: "Premium Package", delivery: "7 days", deliveryDays: 7, revisions: 3, features: ["Premium deliverable", "Source files", "Commercial use"] };
        return gig.basicPackage || gig.pricing?.basic || { price: gig.startingPrice || 450, title: "Basic Package", delivery: "3 days", deliveryDays: 3, revisions: 1, features: ["Core deliverable"] };
    };

    // Resolve the effective package key (fall back to basic if the requested tier isn't saved on the gig)
    const effectivePackageKey: "basic" | "standard" | "premium" =
        packageKey === 'premium' && (gig?.premiumPackage || gig?.pricing?.premium) ? 'premium'
            : packageKey === 'standard' && (gig?.standardPackage || gig?.pricing?.standard) ? 'standard'
                : 'basic';

    const pkg = getPackageData(gig, effectivePackageKey);

    const priceNum = pkg?.price || 0;
    const serviceFee = Math.round(priceNum * SERVICE_FEE_PERCENT);
    const total = priceNum + serviceFee;

    const [step, setStep] = useState<CheckoutStep>("review");
    const [processing, setProcessing] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [requirements, setRequirements] = useState("");
    const [orderTitle, setOrderTitle] = useState("");
    const [referenceUrl, setReferenceUrl] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Scroll to top when changing steps
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, [step]);


    const validate = () => {
        const e: Record<string, string> = {};
        if (!orderTitle.trim()) e.orderTitle = "Project title is required";
        if (!requirements.trim() || requirements.trim().length < 20) e.requirements = "Please describe your requirements (at least 20 characters)";
        if (!agreedToTerms) e.terms = "You must agree to the terms";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmitRequest = async () => {
        if (!validate()) return;
        setProcessing(true);
        try {
            const deliveryDays = pkg?.deliveryDays || 7;
            const deadlineDate = new Date();
            deadlineDate.setDate(deadlineDate.getDate() + deliveryDays);

            const combinedRequirements = referenceUrl.trim()
                ? `${requirements.trim()}\n\nReference Links: ${referenceUrl.trim()}`
                : requirements.trim();

            await freelanceApi.requestOrder({
                gigId: serviceId,
                packageType: effectivePackageKey,
                requirements: combinedRequirements,
                clientDeadline: deadlineDate.toISOString(),
                projectTitle: orderTitle.trim(),
            });

            toast.success("Order request sent to freelancer!");
            setStep("success");
        } catch (error: any) {
            console.error("Order request failed:", error);
            toast.error(error.response?.data?.message || "Failed to submit order request. Please try again.");
        } finally {
            setProcessing(false);
        }
    };

    // Loading guard
    if (loadingGig) {
        return <FreelanceCheckoutSkeleton />;
    }

    // Not found guard
    if (!gig || !pkg) {
        return (
            <div className="min-h-screen bg-[#FBFCFF] flex flex-col items-center justify-center gap-4 font-plus-jakarta text-[#0A0A0A]">
                <div className="text-4xl">🔍</div>
                <h1 className="text-xl font-black text-[#0A0A0A]">Service not found</h1>
                <Link href="/" className="px-6 py-3 bg-[#0A0A0A] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-600 transition-all">
                    Back to Marketplace
                </Link>
            </div>
        );
    }

    const stepLabels: CheckoutStep[] = ["review", "requirements", "confirm"];
    const stepIndex = stepLabels.indexOf(step);
    if (step === "success") {
        return <SuccessScreen sellerName={`${(gig.sellerId as any)?.firstName} ${(gig.sellerId as any)?.lastName}`} pkg={pkg} total={total} priceSymbol="₹" router={router} />;
    }

    return (
        <div className="w-full">
            {/* PROGRESS BAR */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-10 pb-4 flex justify-center">
                <div className="flex items-center justify-between gap-3 sm:gap-4 max-w-2xl w-full mx-auto">
                    {["Review Package", "Requirements", "Confirm & Send"].map((label, i) => (
                        <React.Fragment key={i}>
                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-black transition-all duration-300 ${i < stepIndex ? "bg-[#6941C6] text-white" : i === stepIndex ? "bg-[#6941C6] text-white shadow-md shadow-purple-500/20 ring-4 ring-purple-100 dark:ring-purple-950/40" : "bg-gray-100 dark:bg-zinc-800 text-gray-400"}`}>
                                    {i < stepIndex ? <Check size={13} strokeWidth={3} /> : i + 1}
                                </div>
                                <span className={`text-[12px] sm:text-[13px] font-bold hidden sm:block transition-colors ${i === stepIndex ? "text-slate-900 dark:text-zinc-50" : i < stepIndex ? "text-[#6941C6]" : "text-gray-400"}`}>{label}</span>
                            </div>
                            {i < 2 && <div className={`flex-1 h-0.5 transition-all duration-500 ${i < stepIndex ? "bg-[#6941C6]" : "bg-gray-200 dark:bg-zinc-800"}`} />}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            {/* PAGE HEADER */}
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-6 sm:pb-8 pt-5">
                <AnimatePresence mode="wait">
                    <motion.div key={step} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.2 }}>
                        {step === "review" && (
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2.5">Review Your Order</h1>
                                <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium">Confirm the service and package details before entering project requirements.</p>
                            </div>
                        )}
                        {step === "requirements" && (
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2.5">Your Requirements</h1>
                                <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium">Help the seller understand exactly what you need for this project.</p>
                            </div>
                        )}
                        {step === "confirm" && (
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2.5">Confirm Order Request</h1>
                                <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium">Review your brief before sending it to the freelancer.</p>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* MAIN GRID */}
            <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-6 sm:pb-8 grid lg:grid-cols-[1fr_380px] gap-6 sm:gap-8 items-start">
                {/* LEFT: Step content */}
                <AnimatePresence mode="wait">
                    <motion.div key={step} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.25 }}>
                        {/* STEP 1: Review */}
                        {step === "review" && (
                            <div className="space-y-4 sm:space-y-6">
                                <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col divide-y divide-slate-200/80 dark:divide-zinc-800">
                                    {/* Service+package card */}
                                    <div className="p-4 sm:p-6">
                                        <div className="flex items-start justify-between gap-3 sm:gap-5 mb-5 sm:mb-6">
                                            <div className="flex items-start gap-3 sm:gap-5">
                                                {(gig.sellerId as any)?.avatar ? (
                                                    <img src={(gig.sellerId as any).avatar} alt={(gig.sellerId as any)?.firstName} className="w-14 h-14 sm:w-18 sm:h-18 rounded-md object-cover border border-slate-200/80 flex-shrink-0" />
                                                ) : (
                                                    <div className="w-14 h-14 sm:w-18 sm:h-18 rounded-md bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xl sm:text-2xl border border-slate-200/80 flex-shrink-0">
                                                        {(gig.sellerId as any)?.firstName?.charAt(0)?.toUpperCase() || 'S'}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                                                        <span className="text-[13px] sm:text-sm font-bold text-indigo-600 dark:text-indigo-400">Level 2 Seller</span>
                                                        <span className="w-1 h-1 bg-slate-300 dark:bg-zinc-700 rounded-full hidden sm:block" />
                                                        <span className="flex items-center gap-1 text-[9px] sm:text-xs font-bold text-amber-600 dark:text-amber-500">
                                                            <Star size={12} className="fill-amber-500 text-amber-500" />{gig.rating} ({gig.reviewCount})
                                                        </span>
                                                    </div>
                                                    <h3 className="font-bold text-slate-900 dark:text-zinc-50 text-sm sm:text-base">{(gig.sellerId as any)?.firstName} {(gig.sellerId as any)?.lastName}</h3>
                                                    <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-zinc-400 mt-1 line-clamp-1">{gig.title}</p>
                                                </div>
                                            </div>
                                            <div className="text-right flex-shrink-0">
                                                <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-zinc-50 tracking-tight">₹{pkg.price}</div>
                                                <div className="text-[10px] sm:text-[12px] font-bold text-slate-400 mt-0.5">Package Price</div>
                                            </div>
                                        </div>

                                        <div className="pt-6 border-t border-slate-200/80 dark:border-zinc-800">
                                            <span className="text-[12px] sm:text-[13px] font-bold text-indigo-500 block mb-1">Selected Package</span>

                                            <div className="flex items-start justify-between gap-4 mb-2">
                                                <div>
                                                    <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50">{pkg.title || packageKey}</h4>
                                                    <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-zinc-400 mt-1 max-w-sm">{pkg.description}</p>
                                                </div>

                                                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800/50 px-3 py-1.5 rounded-md border border-slate-200/80 dark:border-zinc-800">
                                                        <Clock size={12} className="text-indigo-500" />{pkg.deliveryDays} Days
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800/50 px-3 py-1.5 rounded-md border border-slate-200/80 dark:border-zinc-800">
                                                        <RotateCw size={12} className="text-indigo-500" />{pkg.revisions} Revisions
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4">
                                                {pkg.features.map((f: string, i: number) => (
                                                    <div key={i} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300">
                                                        <div className="w-4 h-4 rounded-md bg-emerald-100/50 flex items-center justify-center flex-shrink-0 border border-emerald-200/50">
                                                            <Check size={10} className="text-emerald-600" strokeWidth={3} />
                                                        </div>{f}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* How the Gig Request Flow Works */}
                                    <div>
                                        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
                                            <h3 className="font-bold text-slate-900 dark:text-zinc-50 text-md">How Gig Requests Work</h3>
                                        </div>
                                        <div className="divide-y divide-slate-200/80 dark:divide-zinc-800">
                                            {[
                                                { icon: MessageSquare, title: "1. Submit Project Brief", desc: "Specify your project title, requirements, and reference material." },
                                                { icon: Package, title: "2. Freelancer Reviews & Accepts", desc: "The freelancer has 24 hours to review your requirements and accept the request." },
                                                { icon: Lock, title: "3. Fund Escrow upon Acceptance", desc: "Once accepted, you will complete payment via Razorpay to lock funds safely in escrow." },
                                                { icon: Zap, title: `4. Delivery in ${pkg.deliveryDays} Days`, desc: "The workroom opens and the freelancer begins work with full milestone protection." },
                                            ].map((item, i) => (
                                                <div key={i} className="flex items-start gap-4 px-6 py-5 hover:bg-slate-50/50 dark:hover:bg-zinc-800/50 transition-colors">
                                                    <div className="w-10 h-10 rounded-md bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 flex-shrink-0 border border-indigo-100/50 dark:border-indigo-800/50">
                                                        <item.icon size={18} />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-sm text-slate-900 dark:text-zinc-50 mb-1">{item.title}</div>
                                                        <div className="text-[13px] font-medium text-slate-500 dark:text-zinc-400 leading-relaxed">{item.desc}</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="p-4 sm:p-6 bg-slate-50/50 dark:bg-zinc-800/30">
                                        <button onClick={() => setStep("requirements")} className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99] cursor-pointer">
                                            Continue to Requirements <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 2: Requirements */}
                        {step === "requirements" && (
                            <div className="space-y-6">
                                <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm p-6 sm:p-8 space-y-6">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-2">
                                            Project Title <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={orderTitle}
                                            onChange={e => { setOrderTitle(e.target.value); setErrors(p => ({ ...p, orderTitle: "" })); }}
                                            placeholder="e.g. Modern E-commerce Website Design"
                                            className={`w-full bg-slate-50 dark:bg-zinc-950 rounded-md border border-slate-200/80 dark:border-zinc-800 px-4 py-3 text-sm font-medium text-slate-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 transition-all placeholder:text-slate-400 ${errors.orderTitle ? "ring-2 ring-rose-500/30 border-rose-300 bg-rose-50/30 dark:bg-rose-950/20" : ""}`}
                                        />
                                        {errors.orderTitle && <span className="text-xs font-bold text-rose-500 flex items-center gap-1 mt-1.5"><AlertCircle size={11} />{errors.orderTitle}</span>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-2">
                                            Project Description <span className="text-rose-500">*</span>
                                        </label>
                                        <textarea
                                            value={requirements}
                                            onChange={e => { setRequirements(e.target.value); setErrors(p => ({ ...p, requirements: "" })); }}
                                            placeholder="Describe your project in detail... what you're building, target audience, style preferences, deliverables..."
                                            rows={7}
                                            className={`w-full bg-slate-50 dark:bg-zinc-950 rounded-md border border-slate-200/80 dark:border-zinc-800 px-4 py-3 text-sm font-medium text-slate-900 dark:text-zinc-50 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 transition-all placeholder:text-slate-400 ${errors.requirements ? "ring-2 ring-rose-500/30 border-rose-300 bg-rose-50/30 dark:bg-rose-950/20" : ""}`}
                                        />
                                        <div className="flex items-center justify-between mt-1.5">
                                            {errors.requirements
                                                ? <span className="text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle size={11} />{errors.requirements}</span>
                                                : <span className="text-xs font-medium text-slate-400">Minimum 20 characters</span>
                                            }
                                            <span className={`text-xs font-bold ${requirements.length >= 20 ? "text-emerald-500" : "text-slate-400"}`}>{requirements.length} chars</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-2">
                                            Reference Links <span className="text-slate-500 dark:text-zinc-400 font-medium">(optional)</span>
                                        </label>
                                        <div className="relative group">
                                            <input
                                                type="url"
                                                value={referenceUrl}
                                                onChange={e => setReferenceUrl(e.target.value)}
                                                placeholder="https://dribbble.com/your-inspiration or Figma link"
                                                className="w-full bg-slate-50 dark:bg-zinc-950 rounded-md border border-slate-200/80 dark:border-zinc-800 px-4 py-3 pl-10 text-sm font-medium text-slate-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 transition-all placeholder:text-slate-400"
                                            />
                                            <Package size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 pt-2">
                                    <button onClick={() => setStep("review")} className="h-12 px-6 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 rounded-md text-sm font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all active:scale-95 cursor-pointer shadow-sm">Back</button>
                                    <button
                                        onClick={() => {
                                            const e: Record<string, string> = {};
                                            if (!orderTitle.trim()) e.orderTitle = "Project title is required";
                                            if (!requirements.trim() || requirements.trim().length < 20) e.requirements = "Please describe your requirements (at least 20 characters)";
                                            if (Object.keys(e).length > 0) { setErrors(e); return; }
                                            setStep("confirm");
                                        }}
                                        className="flex-1 h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99] cursor-pointer"
                                    >
                                        Review & Confirm <ChevronRight size={18} />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 3: Confirm & Submit Request */}
                        {step === "confirm" && (
                            <div className="space-y-6">
                                <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col divide-y divide-slate-200/80 dark:divide-zinc-800">
                                    <div className="p-4 sm:p-5 space-y-6">
                                        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-zinc-800 pb-4">
                                            <div>
                                                <span className="block text-sm font-bold text-indigo-500 mb-1">Project Summary</span>
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-50">{orderTitle}</h3>
                                            </div>
                                            <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50 rounded-md text-xs font-bold capitalize">
                                                {effectivePackageKey} Package
                                            </span>
                                        </div>

                                        <div>
                                            <span className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-2">Requirements</span>
                                            <p className="text-sm text-slate-700 dark:text-zinc-300 font-medium leading-relaxed bg-slate-50 dark:bg-zinc-800/50 rounded-md p-4 border border-slate-200/80 dark:border-zinc-800 whitespace-pre-line">
                                                {requirements}
                                            </p>
                                            {referenceUrl && (
                                                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-3 truncate bg-indigo-50/50 dark:bg-indigo-900/10 p-2 rounded-md border border-indigo-100/50 dark:border-indigo-800/30">
                                                    Link: {referenceUrl}
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 pt-2">
                                            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-md border border-slate-200/80 dark:border-zinc-800 text-center">
                                                <span className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-1">Estimated Delivery</span>
                                                <p className="text-base font-bold text-slate-700 dark:text-zinc-300">{pkg.deliveryDays} Days</p>
                                            </div>
                                            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-md border border-slate-200/80 dark:border-zinc-800 text-center">
                                                <span className="block text-sm font-bold text-slate-900 dark:text-zinc-50 mb-1">Escrow Budget</span>
                                                <p className="text-base font-bold text-slate-700 dark:text-zinc-300">₹{total}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Escrow Explanation Notice & Submit */}
                                    <div className="p-6 sm:p-8 bg-slate-50/50 dark:bg-zinc-800/30 space-y-6">
                                        <div className="bg-emerald-50/50 dark:bg-emerald-900/10 rounded-md p-5 border border-emerald-200/50 dark:border-emerald-800/50 flex items-start gap-3.5 shadow-sm">
                                            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                                            <div>
                                                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 mb-1">
                                                    No payment taken today
                                                </h4>
                                                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300/80 leading-relaxed">
                                                    Your request will be submitted to <strong>{(gig.sellerId as any)?.firstName} {(gig.sellerId as any)?.lastName}</strong> for review. Once the freelancer accepts, you will receive a notification to fund the escrow (₹{total}) via Razorpay.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="relative">
                                            <div className={`flex items-start gap-3 p-4 rounded-md border transition-all shadow-sm ${errors.terms ? "border-rose-300 bg-rose-50/50 dark:bg-rose-900/10" : "border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900"}`}>
                                                <button onClick={() => { setAgreedToTerms(p => !p); setErrors(e => ({ ...e, terms: "" })); }} className={`w-5 h-5 rounded border flex items-center justify-center flex-shrink-0 mt-0.5 transition-all cursor-pointer ${agreedToTerms ? "bg-indigo-600 border-indigo-600" : "border-slate-300 dark:border-zinc-600"}`}>
                                                    {agreedToTerms && <Check size={14} strokeWidth={3} className="text-white" />}
                                                </button>
                                                <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 leading-relaxed">
                                                    I agree to FreelanceHub&apos;s <Link href="/terms" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold cursor-pointer hover:underline">Terms of Service</Link> and confirm my project brief is accurate.
                                                </p>
                                            </div>
                                            {errors.terms && <span className="text-xs font-bold text-rose-500 flex items-center gap-1 mt-2 absolute -bottom-5"><AlertCircle size={11} />{errors.terms}</span>}
                                        </div>

                                        <div className="flex items-center gap-3 pt-4">
                                            <button onClick={() => setStep("requirements")} className="h-12 px-6 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 rounded-md text-sm font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all cursor-pointer shadow-sm">Back</button>
                                            <button onClick={handleSubmitRequest} disabled={processing} className="flex-1 h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer">
                                                {processing ? <><Loader2 size={18} className="animate-spin" />Submitting...</> : <><Send size={15} />Send Order Request</>}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>

                {/* RIGHT SIDEBAR: Order Summary */}
                <div className="lg:sticky lg:top-8 lg:self-start">
                    <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col divide-y divide-slate-200/80 dark:divide-zinc-800">
                        {/* Order Summary */}
                        <div>
                            <div className="p-5 border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
                                <div className="text-[13px] font-bold text-slate-500 dark:text-zinc-400 mb-3">Order Summary</div>
                                <div className="text-sm font-bold text-slate-900 dark:text-zinc-50 leading-snug line-clamp-2">{gig.title}</div>
                            </div>
                            <div className="p-5 space-y-3">
                                <div className="text-[13px] font-bold text-indigo-500 dark:text-indigo-400 mb-3">{pkg.title} Package</div>
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium text-slate-500 dark:text-zinc-400">Package Price</span>
                                    <span className="font-bold text-slate-900 dark:text-zinc-50">₹{pkg.price}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium text-slate-500 dark:text-zinc-400">Service Fee <span className="text-slate-400 dark:text-zinc-500 text-[10px]">(10%)</span></span>
                                    <span className="font-bold text-slate-900 dark:text-zinc-50">₹{serviceFee}</span>
                                </div>
                                <div className="h-px bg-slate-200/80 dark:bg-zinc-800 my-2" />
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-bold text-slate-900 dark:text-zinc-50">Total Escrow</span>
                                    <span className="text-xl font-bold text-slate-900 dark:text-zinc-50">₹{total}</span>
                                </div>
                            </div>
                            <div className="px-5 pb-5 grid grid-cols-2 gap-3">
                                <div className="bg-slate-50 dark:bg-zinc-800/50 rounded-md border border-slate-200/80 dark:border-zinc-800 p-3 text-center">
                                    <div className="text-[13px] font-bold text-slate-500 dark:text-zinc-400 mb-1">Delivery</div>
                                    <div className="text-sm font-bold text-slate-900 dark:text-zinc-50">{pkg.deliveryDays} Days</div>
                                </div>
                                <div className="bg-slate-50 dark:bg-zinc-800/50 rounded-md border border-slate-200/80 dark:border-zinc-800 p-3 text-center">
                                    <div className="text-[13px] font-bold text-slate-500 dark:text-zinc-400 mb-1">Revisions</div>
                                    <div className="text-sm font-bold text-slate-900 dark:text-zinc-50">{pkg.revisions}</div>
                                </div>
                            </div>
                        </div>

                        {/* Seller card */}
                        <div className="p-5">
                            <div className="text-[13px] font-bold text-indigo-500 dark:text-zinc-400 mb-4">Your Seller</div>
                            <div className="flex items-center gap-3">
                                <div className="relative">
                                    {(gig.sellerId as any)?.avatar ? (
                                        <img src={(gig.sellerId as any).avatar} alt={(gig.sellerId as any)?.firstName} className="w-12 h-12 rounded-md object-cover border border-slate-200/80 flex-shrink-0" />
                                    ) : (
                                        <div className="w-12 h-12 rounded-md bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-lg border border-slate-200/80 flex-shrink-0">
                                            {(gig.sellerId as any)?.firstName?.charAt(0)?.toUpperCase() || 'S'}
                                        </div>
                                    )}
                                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white dark:border-zinc-900" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 dark:text-zinc-50 text-sm mb-1.5">{(gig.sellerId as any)?.firstName} {(gig.sellerId as any)?.lastName}</div>
                                    <div className="text-[13px] font-bold text-indigo-600 dark:text-indigo-400">Level 2 Seller</div>
                                    <div className="flex items-center gap-1 mt-1.5">
                                        <Star size={12} className="fill-amber-500 text-amber-500" />
                                        <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">{gig.rating}</span>
                                        <span className="text-xs text-slate-400 dark:text-zinc-500">({gig.reviewCount} reviews)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Trust badges */}
                        <div className="p-5 space-y-4 bg-slate-50/50 dark:bg-zinc-800/30">
                            {[
                                { icon: Shield, text: "Escrow funds released only after work is approved", color: "emerald" },
                                { icon: Lock, text: "Direct freelancer approval before any money is paid", color: "indigo" },
                                { icon: MessageSquare, text: "Live workroom and chat throughout delivery", color: "blue" },
                            ].map(({ icon: Icon, text, color }, i) => (
                                <div key={i} className="flex items-start gap-3">
                                    <div className={`w-8 h-8 rounded-md bg-${color}-50 dark:bg-${color}-900/20 flex items-center justify-center text-${color}-600 dark:text-${color}-400 flex-shrink-0 border border-${color}-100/50 dark:border-${color}-800/50`}>
                                        <Icon size={16} />
                                    </div>
                                    <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 leading-relaxed">{text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function SuccessScreen({ sellerName, pkg, total, priceSymbol, router }: { sellerName: string; pkg: any; total: number; priceSymbol: string; router: ReturnType<typeof useRouter> }) {
    return (
        <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-16">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", duration: 0.6 }} className="max-w-lg w-full bg-white dark:bg-zinc-900 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-sm p-8 sm:p-10 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 12 }} className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-100/50 dark:border-emerald-800/50">
                    <CheckCircle2 size={40} strokeWidth={2.5} className="text-emerald-600 dark:text-emerald-400" />
                </motion.div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight mb-2">Order Request Sent!</h1>
                <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mb-8 leading-relaxed">
                    Your request has been submitted to <strong className="text-slate-900 dark:text-zinc-50">{sellerName}</strong>. The freelancer will review your requirements within 24 hours. Once accepted, you will be prompted to fund escrow to start the project.
                </p>

                <div className="bg-slate-50 dark:bg-zinc-800/50 rounded-md p-5 mb-8 text-left border border-slate-200/80 dark:border-zinc-800">
                    <div className="font-bold text-sm text-slate-900 dark:text-zinc-50 mb-1">{pkg.title || "Selected Package"}</div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium mb-4">{pkg.description}</div>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-bold text-slate-600 dark:text-zinc-300">
                        <span className="flex items-center gap-1.5"><Clock size={14} className="text-indigo-500" />{pkg.deliveryDays} Days</span>
                        <span className="flex items-center gap-1.5"><RotateCw size={14} className="text-indigo-500" />{pkg.revisions} Revisions</span>
                        <span className="flex items-center gap-1.5 ml-auto text-slate-900 dark:text-zinc-50">
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-bold">Escrow</span>
                            <span className="text-base">{priceSymbol}{total}</span>
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                    <Link href="/client/orders" className="w-full sm:flex-1 h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-[13px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]">
                        <Package size={16} /> View My Orders
                    </Link>
                    <Link href="/" className="w-full sm:flex-1 h-12 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-md text-[13px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]">
                        Marketplace
                    </Link>
                </div>
            </motion.div>
        </div>
    );
}

function PaymentsRouter() {
    const searchParams = useSearchParams();
    const serviceId = searchParams.get("serviceId") || "";

    if (serviceId) {
        return <FreelanceCheckoutInner />;
    }

    return <ClientPaymentsPageContent />;
}

export default function ClientPaymentsPage() {
    return (
        <Suspense fallback={<FreelanceCheckoutSkeleton />}>
            <PaymentsRouter />
        </Suspense>
    );
}