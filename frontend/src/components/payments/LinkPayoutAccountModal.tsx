"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    X, Landmark, Check,
    ShieldCheck, Smartphone, Building2, Loader2, CreditCard, User, Hash, ChevronDown, Zap
} from "lucide-react";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";

export type PayoutAccountType = 'upi' | 'bank';

export interface PayoutAccountData {
    accountType: PayoutAccountType;
    upiId?: string;
    upi?: string;
    accountNumber?: string;
    ifsc?: string;
    bankName?: string;
    holderName?: string;
}

interface FormErrors {
    holderName?: string;
    bankName?: string;
    ifsc?: string;
    accountNumber?: string;
    confirmAccountNumber?: string;
    upiId?: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSaved: (account: PayoutAccountData) => void;
    currentAccount?: PayoutAccountData | null;
}

export default function LinkPayoutAccountModal({ isOpen, onClose, onSaved, currentAccount }: Props) {
    const [formType, setFormType] = useState<PayoutAccountType>('bank');
    const [saveAccountLoading, setSaveAccountLoading] = useState(false);
    const [formErrors, setFormErrors] = useState<FormErrors>({});

    const [formData, setFormData] = useState({
        upiId: '',
        accountNumber: '',
        confirmAccountNumber: '',
        ifsc: '',
        bankName: '',
        holderName: ''
    });

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    useEffect(() => {
        if (isOpen) {
            setFormErrors({});
            if (currentAccount) {
                const isBank = (currentAccount.accountType || (currentAccount as any).type) === 'bank';
                setFormType(isBank ? 'bank' : 'upi');
                setFormData({
                    upiId: currentAccount.upiId || currentAccount.upi || '',
                    accountNumber: currentAccount.accountNumber || '',
                    confirmAccountNumber: currentAccount.accountNumber || '',
                    ifsc: currentAccount.ifsc || '',
                    bankName: currentAccount.bankName || '',
                    holderName: currentAccount.holderName || '',
                });
            } else {
                setFormType('bank');
                setFormData({
                    upiId: '',
                    accountNumber: '',
                    confirmAccountNumber: '',
                    ifsc: '',
                    bankName: '',
                    holderName: ''
                });
            }
        }
    }, [currentAccount, isOpen]);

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
            const payload: PayoutAccountData = { accountType: formType };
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
            const res = await freelanceApi.saveRefundAccount(payload);
            const savedAccount = res.refundAccount || payload;
            onSaved(savedAccount);
            toast.success("Payout account saved successfully!");
            onClose();
        } catch {
            toast.error("Failed to save payout account. Please try again.");
        } finally {
            setSaveAccountLoading(false);
        }
    };

    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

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
                        className="relative w-full max-w-[min(760px,95vw)] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">Link Payout Account</h2>
                                <p className="text-xs font-medium text-slate-400">Choose how you&apos;d like to receive your payouts.</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex flex-col md:flex-row overflow-y-auto min-h-[380px]">
                            {/* Left Pane: Selection */}
                            <div className="w-full md:w-[240px] border-b md:border-b-0 md:border-r border-slate-100 p-5 space-y-3 bg-slate-50/50 shrink-0">
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-2">PAYOUT METHOD</label>

                                <div className="space-y-2">
                                    {/* UPI Option */}
                                    <button
                                        type="button"
                                        onClick={() => setFormType("upi")}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left cursor-pointer ${formType === 'upi'
                                                ? 'bg-blue-50/60 border-blue-600 shadow-xs'
                                                : 'bg-white border-slate-200/80 hover:border-slate-300'
                                            }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all shrink-0 ${formType === 'upi' ? 'bg-blue-600 text-white border-transparent' : 'bg-slate-100 text-slate-500 border-slate-200'
                                            }`}>
                                            <Smartphone size={16} />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-xs font-bold truncate ${formType === 'upi' ? 'text-blue-600' : 'text-slate-900'}`}>UPI ID</span>
                                            <span className="text-[10px] font-medium text-slate-400 truncate">Instant transfers via VPA</span>
                                        </div>
                                    </button>

                                    {/* Bank Option */}
                                    <button
                                        type="button"
                                        onClick={() => setFormType("bank")}
                                        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left cursor-pointer ${formType === 'bank'
                                                ? 'bg-blue-50/60 border-blue-600 shadow-xs'
                                                : 'bg-white border-slate-200/80 hover:border-slate-300'
                                            }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all shrink-0 ${formType === 'bank' ? 'bg-blue-600 text-white border-transparent' : 'bg-slate-100 text-slate-500 border-slate-200'
                                            }`}>
                                            <Building2 size={16} />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-xs font-bold truncate ${formType === 'bank' ? 'text-blue-600' : 'text-slate-900'}`}>Bank Account</span>
                                            <span className="text-[10px] font-medium text-slate-400 truncate">IMPS / NEFT to bank</span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Right Pane: Form */}
                            <div className="flex-1 p-5 md:p-6 bg-white space-y-4">
                                <div>
                                    <h3 className="text-sm font-extrabold text-slate-900">
                                        {formType === 'bank' ? 'Add Bank Account' : 'Add UPI ID'}
                                    </h3>
                                    <p className="text-xs font-medium text-slate-400 mt-0.5">
                                        {formType === 'bank' ? 'Settled via secure IMPS / NEFT rails.' : 'Instant settlement to your linked VPA handle.'}
                                    </p>
                                </div>

                                {formType === 'bank' ? (
                                    <div className="space-y-3.5">
                                        {/* Account Holder Name */}
                                        <div>
                                            <label className="text-[11px] font-bold text-slate-700 block mb-1">Account Holder Name</label>
                                            <div className="relative flex items-center">
                                                <User size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    placeholder="Full name as per bank"
                                                    maxLength={50}
                                                    value={formData.holderName}
                                                    onChange={(e) => handleHolderNameChange(e.target.value)}
                                                    className={`w-full h-9.5 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.holderName
                                                            ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                            : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                        }`}
                                                />
                                            </div>
                                            {formErrors.holderName && <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.holderName}</p>}
                                        </div>

                                        {/* Account Number & Confirm Account Number */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[11px] font-bold text-slate-700 block mb-1">Account Number</label>
                                                <div className="relative flex items-center">
                                                    <CreditCard size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                    <input
                                                        type="text"
                                                        placeholder="Enter account number"
                                                        maxLength={18}
                                                        value={formData.accountNumber}
                                                        onChange={(e) => handleAccountNumberChange(e.target.value)}
                                                        className={`w-full h-9.5 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.accountNumber
                                                                ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                                : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                            }`}
                                                    />
                                                </div>
                                                {formErrors.accountNumber && <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.accountNumber}</p>}
                                            </div>

                                            <div>
                                                <label className="text-[11px] font-bold text-slate-700 block mb-1">Confirm Account Number</label>
                                                <div className="relative flex items-center">
                                                    <CreditCard size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                    <input
                                                        type="text"
                                                        placeholder="Re-enter account number"
                                                        maxLength={18}
                                                        value={formData.confirmAccountNumber}
                                                        onChange={(e) => handleConfirmAccountNumberChange(e.target.value)}
                                                        className={`w-full h-9.5 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.confirmAccountNumber
                                                                ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                                : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                            }`}
                                                    />
                                                </div>
                                                {formErrors.confirmAccountNumber && <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.confirmAccountNumber}</p>}
                                            </div>
                                        </div>

                                        {/* IFSC Code & Bank Name */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[11px] font-bold text-slate-700 block mb-1">IFSC Code</label>
                                                <div className="relative flex items-center">
                                                    <Hash size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                    <input
                                                        type="text"
                                                        placeholder="SBIN0001234"
                                                        maxLength={11}
                                                        value={formData.ifsc}
                                                        onChange={(e) => handleIfscChange(e.target.value)}
                                                        className={`w-full h-9.5 pl-9 pr-3 text-xs font-medium uppercase rounded-xl outline-none transition-all ${formErrors.ifsc
                                                                ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 placeholder:normal-case'
                                                                : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400 placeholder:normal-case'
                                                            }`}
                                                    />
                                                </div>
                                                {formErrors.ifsc && <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.ifsc}</p>}
                                            </div>

                                            <div>
                                                <label className="text-[11px] font-bold text-slate-700 block mb-1">Bank Name (optional)</label>
                                                <div className="relative flex items-center">
                                                    <Landmark size={14} className="absolute left-3 text-slate-400 pointer-events-none z-10" />
                                                    <select
                                                        value={formData.bankName}
                                                        onChange={(e) => handleBankNameChange(e.target.value)}
                                                        className={`w-full h-9.5 pl-9 pr-7 text-xs font-medium rounded-xl outline-none transition-all appearance-none cursor-pointer ${formErrors.bankName
                                                                ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                                : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
                                                            }`}
                                                    >
                                                        <option value="">Select bank name</option>
                                                        <option value="HDFC Bank">HDFC Bank</option>
                                                        <option value="State Bank of India">State Bank of India</option>
                                                        <option value="ICICI Bank">ICICI Bank</option>
                                                        <option value="Axis Bank">Axis Bank</option>
                                                        <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                                                        <option value="Punjab National Bank">Punjab National Bank</option>
                                                        <option value="Other Bank">Other Bank</option>
                                                    </select>
                                                    <ChevronDown size={13} className="absolute right-2.5 text-slate-400 pointer-events-none z-10" />
                                                </div>
                                                {formErrors.bankName && <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.bankName}</p>}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-[11px] font-bold text-slate-700 block mb-1">UPI ID</label>
                                            <div className="relative flex items-center">
                                                <Zap size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    placeholder="example@okhdfcbank"
                                                    value={formData.upiId}
                                                    onChange={(e) => handleUpiIdChange(e.target.value)}
                                                    className={`w-full h-9.5 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.upiId
                                                            ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                            : 'bg-slate-50/50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                        }`}
                                                />
                                            </div>
                                            {formErrors.upiId ? (
                                                <p className="text-[10px] font-medium text-rose-500 mt-1">{formErrors.upiId}</p>
                                            ) : (
                                                <p className="text-[10px] font-medium text-slate-400 mt-1">Payouts will be transferred directly to your verified UPI handle.</p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Save Button */}
                                <div className="pt-2 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleSaveAccount}
                                        disabled={saveAccountLoading}
                                        className="h-10 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 cursor-pointer active:scale-95 disabled:cursor-not-allowed"
                                    >
                                        {saveAccountLoading && <Loader2 size={14} className="animate-spin text-white" />}
                                        {formType === 'bank' ? 'Save Bank Account' : 'Save UPI ID'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}
