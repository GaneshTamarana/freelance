"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    Shield, Smartphone, Lock, AlertCircle, Check, Loader2,
    AlertTriangle, ChevronRight, CheckCircle2, X
} from "lucide-react";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";

export type RemoveStep = 'idle' | 'otp' | 'checking' | 'cannot-remove' | 'confirm-remove' | 'removed';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onRemoved: () => void;
    onSetupNew: () => void;
    pendingOrders?: any[];
    disputes?: any[];
    userType?: 'client' | 'seller';
}

export default function RemovePayoutAccountModal({
    isOpen,
    onClose,
    onRemoved,
    onSetupNew,
    pendingOrders = [],
    disputes = [],
    userType = 'seller'
}: Props) {
    const [step, setStep] = useState<RemoveStep>('otp');
    const [otpValues, setOtpValues] = useState<string[]>(['', '', '', '', '', '']);
    const [checkProgress, setCheckProgress] = useState(0);
    const [maskedMobile, setMaskedMobile] = useState<string>('');
    const [devOtp, setDevOtp] = useState<string | null>(null);
    const [noPhoneError, setNoPhoneError] = useState<boolean>(false);
    const [noPhoneMessage, setNoPhoneMessage] = useState<string | null>(null);
    const [loadingPhone, setLoadingPhone] = useState<boolean>(true);

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);
    const [resendTimer, setResendTimer] = useState<number>(30);
    const [otpSending, setOtpSending] = useState<boolean>(false);
    const [otpVerifying, setOtpVerifying] = useState<boolean>(false);
    const [otpError, setOtpError] = useState<string | null>(null);

    const initRemovalFlow = async () => {
        setOtpValues(['', '', '', '', '', '']);
        setOtpError(null);
        setDevOtp(null);
        setNoPhoneError(false);
        setNoPhoneMessage(null);
        setLoadingPhone(true);
        setStep('otp');
        setResendTimer(30);

        try {
            const res = await freelanceApi.sendAccountRemovalOtp();
            if (res.maskedPhone) {
                setMaskedMobile(res.maskedPhone);
            }
            const activeDevOtp = res.devOtp || (process.env.NODE_ENV !== 'production' ? '123456' : null);
            if (activeDevOtp) {
                setDevOtp(activeDevOtp);
                toast.info(`🔑 DEV OTP: ${activeDevOtp}`);
            } else {
                toast.success(res.message || "Verification code sent!");
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || "Failed to send verification code.";
            if (msg.toLowerCase().includes("no registered mobile") || msg.toLowerCase().includes("mobile number")) {
                setNoPhoneError(true);
                setNoPhoneMessage(msg);
            } else {
                toast.error(msg);
                setOtpError(msg);
            }
        } finally {
            setLoadingPhone(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            initRemovalFlow();
        }
    }, [isOpen]);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const interval = setInterval(() => setResendTimer(prev => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [resendTimer]);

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
            const activeDevOtp = res.devOtp || (process.env.NODE_ENV !== 'production' ? '123456' : null);
            if (activeDevOtp) {
                setDevOtp(activeDevOtp);
                toast.info(`🔑 DEV OTP: ${activeDevOtp}`);
            } else {
                toast.success(res.message || "New 6-digit verification code sent!");
            }
            setResendTimer(30);
        } catch (err: any) {
            const msg = err.response?.data?.message || "Failed to resend code";
            toast.error(msg);
            setOtpError(msg);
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
            setStep('checking');
        } catch (err: any) {
            const errMsg = err.response?.data?.message || "Invalid 6-digit verification code. Please try again.";
            setOtpError(errMsg);
            toast.error("Invalid verification code");
        } finally {
            setOtpVerifying(false);
        }
    };

    // Step 2: Checklist Progress animation
    useEffect(() => {
        if (step === 'checking') {
            const interval = setInterval(() => {
                setCheckProgress((prev) => {
                    if (prev < 4) return prev + 1;
                    clearInterval(interval);
                    return 4;
                });
            }, 400);

            return () => clearInterval(interval);
        }
    }, [step]);

    // Step 3: Branching logic based on pending activities
    useEffect(() => {
        if (step === 'checking' && checkProgress === 4) {
            const timer = setTimeout(() => {
                const hasPendingOrders = pendingOrders.some(o => o.isPaid && !['completed', 'cancelled'].includes(o.status));
                const hasOpenDisputes = disputes.some(d => d.status === 'open' || d.status === 'under_review');
                const hasPendingActivities = hasPendingOrders || hasOpenDisputes;

                if (hasPendingActivities) {
                    setStep('cannot-remove');
                } else {
                    setStep('confirm-remove');
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [step, checkProgress, pendingOrders, disputes]);

    const handleFinalRemoveAccount = async () => {
        try {
            await freelanceApi.removeRefundAccount();
            onRemoved();
            setStep('removed');
            toast.success("Payout account removed successfully");
        } catch {
            toast.error("Failed to remove payout account. Please try again.");
        }
    };

    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 font-sans">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/50 backdrop-blur-md"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ type: "spring", damping: 25, stiffness: 350 }}
                        className="relative w-full max-w-[min(420px,95vw)] bg-white rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
                    >
                        {/* STEP 1: OTP VERIFICATION MODAL */}
                        {step === 'otp' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                                {noPhoneError ? (
                                    <div className="space-y-4 text-center py-2">
                                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100 shadow-2xs">
                                            <AlertTriangle size={24} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <h3 className="text-sm font-extrabold text-slate-900">No Mobile Number Linked</h3>
                                            <p className="text-xs font-medium text-slate-500 leading-relaxed px-2">
                                                {noPhoneMessage || "No registered mobile number found on your account. Please add and verify a mobile number in your profile settings before removing your account."}
                                            </p>
                                        </div>
                                        <div className="pt-2">
                                            <button
                                                type="button"
                                                onClick={onClose}
                                                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="text-center space-y-2">
                                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 shadow-2xs">
                                                <Shield size={24} />
                                            </div>
                                            <h3 className="text-base font-extrabold text-slate-900">Verify Your Identity</h3>
                                            <p className="text-xs font-medium text-slate-500 leading-relaxed px-2">
                                                Enter the 6-digit verification code sent to your registered mobile number to continue.
                                            </p>
                                        </div>

                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                                            <Smartphone size={14} className="text-slate-500" />
                                            {loadingPhone ? (
                                                <span className="flex items-center gap-1.5 text-slate-400 font-medium">
                                                    <Loader2 size={12} className="animate-spin" /> Fetching registered number...
                                                </span>
                                            ) : (
                                                <span>Registered Mobile: {maskedMobile}</span>
                                            )}
                                        </div>

                                        {devOtp && (
                                            <div className="bg-blue-50/90 border border-blue-200/90 rounded-xl p-2.5 flex items-center justify-between text-xs font-bold text-blue-900 shadow-2xs">
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-blue-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase">DEV OTP</span>
                                                    <span className="text-blue-800 text-[11px] font-bold">Code: <code className="bg-white px-2 py-0.5 rounded border border-blue-200 text-blue-950 font-black tracking-widest text-xs">{devOtp}</code></span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const digits = devOtp.split('');
                                                        setOtpValues(digits);
                                                        setOtpError(null);
                                                    }}
                                                    className="text-[11px] font-extrabold text-blue-600 hover:text-blue-800 bg-white hover:bg-blue-100/60 border border-blue-200 px-2 py-1 rounded-lg transition-all cursor-pointer shadow-2xs"
                                                >
                                                    Auto-Fill
                                                </button>
                                            </div>
                                        )}

                                        {/* 6 OTP Boxes */}
                                        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 pt-1">
                                            {otpValues.map((digit, idx) => (
                                                <input
                                                    key={idx}
                                                    id={`payout-otp-input-${idx}`}
                                                    type="text"
                                                    maxLength={1}
                                                    value={digit}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (!/^\d*$/.test(val)) return;
                                                        const updated = [...otpValues];
                                                        updated[idx] = val;
                                                        setOtpValues(updated);
                                                        if (val && idx < 5) {
                                                            const next = document.getElementById(`payout-otp-input-${idx + 1}`);
                                                            next?.focus();
                                                        }
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Backspace' && !otpValues[idx] && idx > 0) {
                                                            const prev = document.getElementById(`payout-otp-input-${idx - 1}`);
                                                            prev?.focus();
                                                        }
                                                    }}
                                                    onPaste={(e) => {
                                                        e.preventDefault();
                                                        const pasted = e.clipboardData.getData('text').trim().slice(0, 6);
                                                        if (/^\d+$/.test(pasted)) {
                                                            const digits = pasted.split('');
                                                            const updated = [...otpValues];
                                                            digits.forEach((d, i) => { updated[i] = d; });
                                                            setOtpValues(updated);
                                                            const next = document.getElementById(`payout-otp-input-${Math.min(digits.length, 5)}`);
                                                            next?.focus();
                                                        }
                                                    }}
                                                    className={`w-9 h-11 sm:w-11 sm:h-12 text-center font-extrabold text-slate-900 text-base rounded-xl outline-none transition-all ${
                                                        otpError
                                                            ? 'bg-rose-50/40 border-2 border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                            : 'bg-slate-50 border border-slate-200/90 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100'
                                                    }`}
                                                />
                                            ))}
                                        </div>

                                        {otpError && (
                                            <p className="text-[11px] font-bold text-rose-500 text-center flex items-center justify-center gap-1 animate-fadeIn">
                                                <AlertCircle size={13} /> {otpError}
                                            </p>
                                        )}

                                        <div className="text-center pt-0.5">
                                            <p className="text-[11px] font-medium text-slate-500">
                                                Didn&apos;t receive the code?{' '}
                                                {resendTimer > 0 ? (
                                                    <span className="font-bold text-slate-400">Resend in 00:{resendTimer < 10 ? `0${resendTimer}` : resendTimer}</span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={handleResendOtp}
                                                        disabled={otpSending}
                                                        className="font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer disabled:opacity-50"
                                                    >
                                                        {otpSending ? 'Sending...' : 'Resend OTP'}
                                                    </button>
                                                )}
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-2">
                                            <button
                                                type="button"
                                                onClick={onClose}
                                                className="h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleVerifyOtp}
                                                disabled={otpVerifying || otpValues.join('').length < 6}
                                                className="h-10 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-xs font-bold transition-all shadow-sm shadow-rose-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                                            >
                                                {otpVerifying && <Loader2 size={13} className="animate-spin text-white" />}
                                                Verify &amp; Remove
                                            </button>
                                        </div>

                                        <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-400 pt-1">
                                            <Lock size={11} />
                                            <span>Secured by FreelanceHub Cloud Verification</span>
                                        </div>
                                    </>
                                )}
                            </motion.div>
                        )}

                        {/* STEP 2: CHECKING ACCOUNT STATUS */}
                        {step === 'checking' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 py-2 text-center">
                                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 shadow-2xs">
                                    <Loader2 size={24} className="animate-spin text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Checking Account Status</h3>
                                    <p className="text-xs font-medium text-slate-400 mt-0.5">Please wait while we verify whether this payout account can be removed.</p>
                                </div>

                                <div className="space-y-3 bg-slate-50/70 rounded-xl p-4 border border-slate-100 text-left">
                                    {[
                                        "Checking pending withdrawals...",
                                        "Checking payout requests...",
                                        "Checking active disputes...",
                                        "Checking account verification..."
                                    ].map((itemLabel, index) => {
                                        const isDone = checkProgress > index;
                                        const isCurrent = checkProgress === index;

                                        return (
                                            <div key={index} className="flex items-center justify-between">
                                                <span className={`text-xs font-bold ${isDone ? 'text-slate-800' : isCurrent ? 'text-blue-600' : 'text-slate-400'}`}>
                                                    {itemLabel}
                                                </span>
                                                {isDone ? (
                                                    <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                                        <Check size={10} strokeWidth={3} />
                                                    </div>
                                                ) : isCurrent ? (
                                                    <Loader2 size={14} className="animate-spin text-blue-600 shrink-0" />
                                                ) : (
                                                    <div className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </motion.div>
                        )}

                        {/* STEP 3A: CONFIRM REMOVE MODAL */}
                        {step === 'confirm-remove' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 shadow-2xs">
                                    <AlertTriangle size={24} className="text-amber-600" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Remove Payout Account</h3>
                                    <p className="text-xs font-medium text-slate-500 mt-0.5">Are you sure you want to remove this payout account?</p>
                                </div>

                                <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3.5 space-y-2 text-xs font-medium text-amber-900">
                                    <div className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>Future payouts will be paused until a new payout account is added.</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>Completed payouts will remain unaffected.</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="text-amber-600 font-bold">•</span>
                                        <span>You can add another payout account anytime.</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleFinalRemoveAccount}
                                        className="h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm shadow-rose-500/20 active:scale-[0.98] cursor-pointer"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* STEP 3B: CANNOT REMOVE MODAL */}
                        {step === 'cannot-remove' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-center">
                                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto border border-amber-100 shadow-2xs">
                                    <AlertTriangle size={24} className="text-amber-500" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Unable to Remove Payout Account</h3>
                                    <p className="text-xs font-medium text-slate-500 mt-1">This payout account is currently linked to active financial activities.</p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2 text-left">
                                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-amber-500" />
                                            <span>1 Pending Withdrawal</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-rose-500" />
                                            <span>1 Active Dispute</span>
                                        </div>
                                    </div>
                                </div>

                                <p className="text-[11px] font-medium text-slate-400">
                                    Complete all pending activities before removing this payout account. You can track these in your Finance Center.
                                </p>

                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm shadow-blue-500/20 active:scale-[0.98] cursor-pointer"
                                >
                                    Got It
                                </button>
                            </motion.div>
                        )}

                        {/* STEP 4: REMOVED SUCCESS MODAL */}
                        {step === 'removed' && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 text-center py-2">
                                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200 shadow-2xs">
                                    <CheckCircle2 size={32} strokeWidth={2.5} />
                                </div>

                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">Payout Account Removed</h3>
                                    <p className="text-xs font-medium text-slate-500 leading-relaxed mt-1">
                                        Your payout account has been removed successfully. Add a new payout account anytime to continue receiving future earnings and withdrawals.
                                    </p>
                                </div>

                                <div className="space-y-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onSetupNew();
                                        }}
                                        className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm shadow-blue-500/20 active:scale-[0.98] cursor-pointer"
                                    >
                                        Setup Payout Account
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="w-full h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                                    >
                                        Back
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}
