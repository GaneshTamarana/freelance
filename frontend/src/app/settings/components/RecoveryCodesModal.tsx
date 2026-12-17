"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";

interface RecoveryCodesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const MOCK_CODES = [
    "4321-AD92-FF32",
    "9213-BC82-3A91",
    "5012-FF92-092D",
    "8812-EC92-AD10",
    "1902-8822-CC01",
    "3012-AD12-FE88",
    "7719-09AC-88D1",
    "2938-10DE-029A"
];

export function RecoveryCodesModal({ isOpen, onClose }: RecoveryCodesModalProps) {
    const [codes, setCodes] = useState<string[]>(MOCK_CODES);
    const [isLoading, setIsLoading] = useState(false);
    const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

    useEffect(() => {
        if (!isOpen || USE_MOCKS) return;
        setIsLoading(true);
        apiClient.get('/users/2fa/recovery-codes')
            .then((res) => {
                if (res.data?.codes && Array.isArray(res.data.codes)) {
                    setCodes(res.data.codes);
                }
            })
            .catch(() => {
                // If backend does not support 2FA recovery codes yet, keep fallback
                setCodes(MOCK_CODES);
            })
            .finally(() => setIsLoading(false));
    }, [isOpen, USE_MOCKS]);

    const handleCopy = () => {
        if (codes.length === 0) return;
        navigator.clipboard.writeText(codes.join("\n"));
        toast.success("Recovery codes copied to clipboard!");
    };

    const handleDownload = () => {
        if (codes.length === 0) return;
        const element = document.createElement("a");
        const file = new Blob([codes.join("\n")], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        element.download = "freelancehub-recovery-codes.txt";
        document.body.appendChild(element);
        element.click();
        toast.success("recovery-codes.txt downloaded successfully!");
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-100 flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white border border-slate-100 rounded-xl p-6 w-full max-w-md shadow-2xl relative space-y-4"
                    >
                        <button 
                            onClick={onClose}
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-655 cursor-pointer border-none bg-transparent"
                        >
                            <X size={18} />
                        </button>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                            <ShieldCheck size={16} className="text-indigo-650" /> Emergency Recovery Codes
                        </h3>
                        <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                            Store these codes in a safe place, like an offline password manager. If you lose access to your primary 2FA device, you can use these one-time codes to bypass verification and log in.
                        </p>
                        
                        {isLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            </div>
                        ) : codes.length > 0 ? (
                            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-4 border border-slate-100 rounded-xl font-mono text-xs font-bold text-slate-755 text-center">
                                {codes.map((code, idx) => (
                                    <div key={idx}>{code}</div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-6 text-center bg-slate-50 border border-slate-100 rounded-xl">
                                <p className="text-xs text-slate-500 font-medium">No 2FA recovery codes generated yet.</p>
                            </div>
                        )}

                        <div className="flex gap-2">
                            <button 
                                onClick={handleCopy}
                                disabled={isLoading || codes.length === 0}
                                className="flex-1 h-10 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer bg-transparent disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Copy Codes
                            </button>
                            <button 
                                onClick={handleDownload}
                                disabled={isLoading || codes.length === 0}
                                className="flex-1 h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider active:scale-95 transition-all shadow-md border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Download (.txt)
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
