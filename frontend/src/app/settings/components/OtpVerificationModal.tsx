import React, { useEffect, useState } from "react";
import { X, Loader2, Mail, Phone, ShieldCheck, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface OtpVerificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    type: "email" | "phone";
    targetValue: string;
    otp: string;
    setOtp: (otp: string) => void;
    onVerify: () => Promise<void>;
    onResend: () => Promise<void>;
    loading: boolean;
}

export function OtpVerificationModal({
    isOpen,
    onClose,
    type,
    targetValue,
    otp,
    setOtp,
    onVerify,
    onResend,
    loading
}: OtpVerificationModalProps) {
    const [timer, setTimer] = useState(60);
    const [resending, setResending] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setTimer(60);
            return;
        }
        setTimer(60);
        const interval = setInterval(() => {
            setTimer(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, [isOpen]);

    const handleResend = async () => {
        if (timer > 0 || resending) return;
        setResending(true);
        try {
            await onResend();
            setTimer(60);
        } finally {
            setResending(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 w-full max-w-md shadow-2xl relative space-y-5"
                    >
                        <button 
                            onClick={onClose}
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer border-none bg-transparent"
                            title="Close"
                        >
                            <X size={18} />
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                                {type === "email" ? <Mail size={22} /> : <Phone size={22} />}
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 dark:text-zinc-50">
                                    Verify {type === "email" ? "Email Address" : "Phone Number"}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                                    We sent a 6-digit verification code to <span className="font-semibold text-slate-800 dark:text-zinc-200">{targetValue}</span>.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                                Enter 6-Digit OTP
                            </label>
                            <input 
                                type="text"
                                maxLength={6}
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                placeholder="000000"
                                className="w-full h-12 px-4 text-center tracking-[0.4em] font-mono text-lg font-bold bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-slate-900 dark:text-zinc-50 outline-none focus:border-indigo-500"
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && otp.length >= 4) {
                                        e.preventDefault();
                                        onVerify();
                                    }
                                }}
                            />
                        </div>

                        <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 dark:text-zinc-400 font-medium">
                                Didn't receive the code?
                            </span>
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={timer > 0 || resending}
                                className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer border-none bg-transparent flex items-center gap-1"
                            >
                                {resending && <Loader2 size={12} className="animate-spin" />}
                                {timer > 0 ? `Resend code in ${timer}s` : "Resend OTP"}
                            </button>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                            <button 
                                type="button"
                                onClick={onClose}
                                className="h-9 px-4 rounded-[9px] text-xs font-bold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all cursor-pointer border-none bg-transparent"
                            >
                                Cancel
                            </button>
                            <button 
                                type="button"
                                onClick={onVerify}
                                disabled={loading || otp.length < 4}
                                className="h-9 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[9px] text-xs font-bold transition-all cursor-pointer border-none disabled:opacity-50 flex items-center gap-1.5 active:scale-95 shadow-2xs"
                            >
                                {loading ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={14} />}
                                Verify & Confirm
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
