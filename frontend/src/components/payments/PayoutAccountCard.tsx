"use client";

import React, { useState, useEffect } from "react";
import {
    Landmark, Smartphone, RotateCcw, Trash2, Plus, Building2,
    User, CreditCard, Hash, ChevronDown, Loader2, Check, ShieldCheck, X, ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import LinkPayoutAccountModal, { PayoutAccountData, PayoutAccountType } from "./LinkPayoutAccountModal";
import RemovePayoutAccountModal from "./RemovePayoutAccountModal";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface Props {
    account: PayoutAccountData | null;
    onAccountUpdated: (account: PayoutAccountData | null) => void;
    userType?: 'client' | 'seller';
    pendingOrders?: any[];
    disputes?: any[];
    forceOpenForm?: boolean;
}

interface FormErrors {
    holderName?: string;
    bankName?: string;
    ifsc?: string;
    accountNumber?: string;
    confirmAccountNumber?: string;
    upiId?: string;
}

export default function PayoutAccountCard({
    account,
    onAccountUpdated,
    userType = 'seller',
    pendingOrders = [],
    disputes = [],
    forceOpenForm = false
}: Props) {
    const cardRef = React.useRef<HTMLDivElement>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [showRemoveModal, setShowRemoveModal] = useState(false);

    useEffect(() => {
        if (forceOpenForm) {
            setIsFormOpen(true);
            if (cardRef.current) {
                cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [forceOpenForm]);

    // Form states for inline editing
    const [formType, setFormType] = useState<PayoutAccountType>('bank');
    const [saveLoading, setSaveLoading] = useState(false);
    const [formErrors, setFormErrors] = useState<FormErrors>({});

    const [formData, setFormData] = useState({
        upiId: '',
        accountNumber: '',
        confirmAccountNumber: '',
        ifsc: '',
        bankName: '',
        holderName: ''
    });

    const isBank = account ? (account.accountType || (account as any).type) === 'bank' : false;

    useEffect(() => {
        if (account) {
            const isAccBank = (account.accountType || (account as any).type) === 'bank';
            setFormType(isAccBank ? 'bank' : 'upi');
            setFormData({
                upiId: account.upiId || account.upi || '',
                accountNumber: account.accountNumber || '',
                confirmAccountNumber: account.accountNumber || '',
                ifsc: account.ifsc || '',
                bankName: account.bankName || '',
                holderName: account.holderName || ''
            });
        }
    }, [account]);

    const getMaskedDetail = () => {
        if (!account) return "";
        if (isBank) {
            const accNum = account.accountNumber || "";
            return accNum.length > 4 ? `••••${accNum.slice(-4)}` : accNum;
        }
        return account.upiId || account.upi || "";
    };

    // Validation handlers
    const handleHolderNameChange = (val: string) => {
        let cleaned = val.replace(/[^a-zA-Z\s]/g, '').replace(/\s+/g, ' ');
        if (cleaned.startsWith(' ')) cleaned = cleaned.trimStart();
        if (cleaned.length > 50) cleaned = cleaned.slice(0, 50);

        setFormData(prev => ({ ...prev, holderName: cleaned }));
        if (!cleaned.trim()) {
            setFormErrors(prev => ({ ...prev, holderName: 'Account holder name is required' }));
        } else if (cleaned.trim().length < 3) {
            setFormErrors(prev => ({ ...prev, holderName: 'Min 3 characters' }));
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
            setFormErrors(prev => ({ ...prev, ifsc: 'IFSC must be 11 characters' }));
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
            err = 'Must be 9-18 digits';
        }

        setFormErrors(prev => ({
            ...prev,
            accountNumber: err,
            confirmAccountNumber: prev.confirmAccountNumber && formData.confirmAccountNumber && formData.confirmAccountNumber !== cleaned
                ? 'Numbers do not match'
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
            setFormErrors(prev => ({ ...prev, confirmAccountNumber: 'Numbers do not match' }));
        } else {
            setFormErrors(prev => ({ ...prev, confirmAccountNumber: undefined }));
        }
    };

    const handleBankNameChange = (val: string) => {
        setFormData(prev => ({ ...prev, bankName: val }));
        if (!val) {
            setFormErrors(prev => ({ ...prev, bankName: 'Select bank name' }));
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
            else if (holder.length < 3) errs.holderName = 'Min 3 characters required';

            if (!formData.accountNumber) errs.accountNumber = 'Account number is required';
            else if (formData.accountNumber.length < 9) errs.accountNumber = 'Must be 9-18 digits';

            if (!formData.confirmAccountNumber) errs.confirmAccountNumber = 'Please confirm account number';
            else if (formData.confirmAccountNumber !== formData.accountNumber) {
                errs.confirmAccountNumber = 'Numbers do not match';
            }

            const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
            if (!formData.ifsc) errs.ifsc = 'IFSC code is required';
            else if (formData.ifsc.length < 11 || !ifscRegex.test(formData.ifsc)) {
                errs.ifsc = 'Invalid IFSC format (e.g. HDFC0001234)';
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
            toast.error('Please fix form errors before saving');
            return;
        }

        setSaveLoading(true);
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
            onAccountUpdated(savedAccount);
            toast.success("Payout account saved successfully!");
            setIsFormOpen(false);
        } catch {
            toast.error("Failed to save payout account. Please try again.");
        } finally {
            setSaveLoading(false);
        }
    };

    return (
        <div ref={cardRef} className="bg-white border border-slate-200/70 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            {/* Top Title Bar */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-heading-h6 font-bold text-slate-900 tracking-tight">
                        {isFormOpen ? (account ? "Update Payout Account" : "Link Payout Account") : "Payout Account"}
                    </h3>
                    <p className="text-caption font-medium text-slate-500 mt-0.5">
                        {isFormOpen ? "Choose how you'd like to receive your payouts." : "Manage where you receive your funds."}
                    </p>
                </div>

                {isFormOpen && (
                    <button
                        type="button"
                        onClick={() => setIsFormOpen(false)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors cursor-pointer"
                        title="Back to Payout Account overview"
                    >
                        <ArrowLeft size={13} /> Back
                    </button>
                )}
            </div>

            {/* Render Link Form Card OR Normal Overview Card */}
            <AnimatePresence mode="wait" initial={false}>
                {isFormOpen ? (
                    /* INLINE LINK PAYOUT ACCOUNT FORM CARD */
                    <motion.div
                        key="payout-form"
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        className="space-y-4 pt-1"
                    >
                        {/* Method Selector Segmented Tabs */}
                        <div className="grid grid-cols-2 gap-2 bg-slate-100/80 p-1 rounded-xl relative">
                            <button
                                type="button"
                                onClick={() => setFormType('upi')}
                                className={`relative flex items-center justify-center gap-2 py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer z-10 ${formType === 'upi' ? 'text-blue-600 font-bold' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                {formType === 'upi' && (
                                    <motion.div
                                        layoutId="activeFormTabPill"
                                        className="absolute inset-0 bg-white rounded-lg shadow-xs border border-slate-200/80"
                                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                                    />
                                )}
                                <Smartphone size={14} className="relative z-10" />
                                <span className="relative z-10">UPI ID</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormType('bank')}
                                className={`relative flex items-center justify-center gap-2 py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer z-10 ${formType === 'bank' ? 'text-blue-600 font-bold' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                {formType === 'bank' && (
                                    <motion.div
                                        layoutId="activeFormTabPill"
                                        className="absolute inset-0 bg-white rounded-lg shadow-xs border border-slate-200/80"
                                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                                    />
                                )}
                                <Building2 size={14} className="relative z-10" />
                                <span className="relative z-10">Bank Account</span>
                            </button>
                        </div>

                        {/* Method Description Header */}
                        <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 overflow-hidden">
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.div
                                    key={formType}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <h4 className="text-xs font-bold text-blue-900">
                                        {formType === 'bank' ? 'Add Bank Account' : 'Add UPI ID'}
                                    </h4>
                                    <p className="text-[11px] font-medium text-blue-700/80 mt-0.5">
                                        {formType === 'bank' ? 'Settled via secure IMPS / NEFT rails.' : 'Instant settlement to your VPA handle.'}
                                    </p>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* Form Fields */}
                        <AnimatePresence mode="wait" initial={false}>
                            {formType === 'bank' ? (
                                <motion.div
                                    key="bank-form-fields"
                                    initial={{ opacity: 0, x: 12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -12 }}
                                    transition={{ duration: 0.18, ease: "easeInOut" }}
                                    className="space-y-3"
                                >
                                    {/* Account Holder Name */}
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                            Account Holder Name
                                        </label>
                                        <div className="relative flex items-center">
                                            <User size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="Full name as per bank"
                                                maxLength={50}
                                                value={formData.holderName}
                                                onChange={(e) => handleHolderNameChange(e.target.value)}
                                                className={`w-full h-9 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.holderName
                                                        ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                        : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                    }`}
                                            />
                                        </div>
                                        {formErrors.holderName && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.holderName}</p>}
                                    </div>

                                    {/* Account Number */}
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                            Account Number
                                        </label>
                                        <div className="relative flex items-center">
                                            <CreditCard size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="Enter account number"
                                                maxLength={18}
                                                value={formData.accountNumber}
                                                onChange={(e) => handleAccountNumberChange(e.target.value)}
                                                className={`w-full h-9 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.accountNumber
                                                        ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                        : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                    }`}
                                            />
                                        </div>
                                        {formErrors.accountNumber && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.accountNumber}</p>}
                                    </div>

                                    {/* Confirm Account Number */}
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                            Confirm Account Number
                                        </label>
                                        <div className="relative flex items-center">
                                            <CreditCard size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="Re-enter account number"
                                                maxLength={18}
                                                value={formData.confirmAccountNumber}
                                                onChange={(e) => handleConfirmAccountNumberChange(e.target.value)}
                                                className={`w-full h-9 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.confirmAccountNumber
                                                        ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                        : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                    }`}
                                            />
                                        </div>
                                        {formErrors.confirmAccountNumber && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.confirmAccountNumber}</p>}
                                    </div>

                                    {/* IFSC Code & Bank Name */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                                IFSC Code
                                            </label>
                                            <div className="relative flex items-center">
                                                <Hash size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    placeholder="SBIN0001234"
                                                    maxLength={11}
                                                    value={formData.ifsc}
                                                    onChange={(e) => handleIfscChange(e.target.value)}
                                                    className={`w-full h-9 pl-9 pr-3 text-xs font-medium uppercase rounded-xl outline-none transition-all ${formErrors.ifsc
                                                            ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 placeholder:normal-case'
                                                            : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400 placeholder:normal-case'
                                                        }`}
                                                />
                                            </div>
                                            {formErrors.ifsc && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.ifsc}</p>}
                                        </div>

                                        <div>
                                            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                                Bank Name (optional)
                                            </label>
                                            <div className="relative flex items-center">
                                                <Landmark size={14} className="absolute left-3 text-slate-400 pointer-events-none z-10" />
                                                <select
                                                    value={formData.bankName}
                                                    onChange={(e) => handleBankNameChange(e.target.value)}
                                                    className={`w-full h-9 pl-9 pr-7 text-xs font-medium rounded-xl outline-none transition-all appearance-none cursor-pointer ${formErrors.bankName
                                                            ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                            : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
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
                                            {formErrors.bankName && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.bankName}</p>}
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="upi-form-fields"
                                    initial={{ opacity: 0, x: -12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 12 }}
                                    transition={{ duration: 0.18, ease: "easeInOut" }}
                                    className="space-y-3"
                                >
                                    {/* Account Holder Name for UPI */}
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                            Account Holder Name
                                        </label>
                                        <div className="relative flex items-center">
                                            <User size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="Full name as per bank"
                                                maxLength={50}
                                                value={formData.holderName}
                                                onChange={(e) => handleHolderNameChange(e.target.value)}
                                                className={`w-full h-9 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.holderName
                                                        ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                        : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                    }`}
                                            />
                                        </div>
                                        {formErrors.holderName && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.holderName}</p>}
                                    </div>

                                    {/* UPI ID */}
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                                            UPI ID / VPA
                                        </label>
                                        <div className="relative flex items-center">
                                            <Smartphone size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                                            <input
                                                type="text"
                                                placeholder="e.g. mobile@upi or name@okhdfcbank"
                                                value={formData.upiId}
                                                onChange={(e) => handleUpiIdChange(e.target.value)}
                                                className={`w-full h-9 pl-9 pr-3 text-xs font-medium rounded-xl outline-none transition-all ${formErrors.upiId
                                                        ? 'bg-rose-50/20 border border-rose-400 text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                        : 'bg-slate-50 border border-slate-200/80 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400'
                                                    }`}
                                            />
                                        </div>
                                        {formErrors.upiId && <p className="text-[10px] font-semibold text-rose-500 mt-1">{formErrors.upiId}</p>}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={handleSaveAccount}
                                disabled={saveLoading}
                                className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                            >
                                {saveLoading ? (
                                    <>
                                        <Loader2 size={14} className="animate-spin" />
                                        Saving Account...
                                    </>
                                ) : (
                                    <>
                                        <Check size={14} strokeWidth={2.5} />
                                        {formType === 'bank' ? 'Save Bank Account' : 'Save UPI ID'}
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="h-10 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer whitespace-nowrap"
                            >
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                ) : (
                    /* NORMAL OVERVIEW CARD */
                    <motion.div
                        key="payout-overview"
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        className="space-y-4"
                    >
                        {account ? (
                            <>
                                {/* Linked Payout Box */}
                                <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                                        {isBank ? <Landmark size={18} /> : <Smartphone size={18} />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-slate-900 truncate">
                                            {isBank ? "Bank Payout Account" : "UPI Payout Handle"}
                                        </p>
                                        <p className="text-xs font-bold text-blue-600 truncate mt-0.5">
                                            {getMaskedDetail()}
                                        </p>
                                    </div>
                                </div>

                                {/* Account Settings Details */}
                                <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Minimum Payout</span>
                                        <span className="font-bold font-mono tabular-nums text-slate-900">₹500</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Transfer Fees</span>
                                        <span className="font-bold font-mono tabular-nums text-emerald-600">0%</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Clearance Period</span>
                                        <span className="font-bold font-mono tabular-nums text-slate-700">5-day hold</span>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center gap-2 pt-2">
                                    <Button
                                        type="button"
                                        onClick={() => setIsFormOpen(true)}
                                        className="flex-1 h-10 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 cursor-pointer active:scale-[0.99]"
                                    >
                                        <RotateCcw size={14} strokeWidth={2} /> Update Details
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => setShowRemoveModal(true)}
                                        className="w-10 h-10 min-h-[44px] bg-rose-50 hover:bg-rose-100 text-rose-500 rounded-xl flex items-center justify-center border border-rose-100/80 transition-all cursor-pointer shrink-0"
                                        title="Remove Payout Account"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                {/* Empty / Unlinked State Overview */}
                                <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4 space-y-3">
                                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                                        <Landmark size={18} />
                                    </div>
                                    <p className="text-xs font-medium text-slate-600 leading-relaxed">
                                        Securely link your bank account to withdraw your earnings. All payments are held in secure escrow.
                                    </p>
                                </div>

                                <div className="space-y-3 pt-1 text-xs">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Minimum Payout</span>
                                        <span className="font-bold font-mono tabular-nums text-slate-900">₹500</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Transfer Fees</span>
                                        <span className="font-bold font-mono tabular-nums text-emerald-600">0%</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <span className="font-medium text-slate-500">Clearance Period</span>
                                        <span className="font-bold font-mono tabular-nums text-slate-700">5-day hold</span>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    onClick={() => setIsFormOpen(true)}
                                    className="w-full h-10 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 cursor-pointer active:scale-[0.99] mt-2"
                                >
                                    <Plus size={16} strokeWidth={2.5} /> Link Account
                                </Button>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modal Fallbacks */}
            <LinkPayoutAccountModal
                isOpen={showLinkModal}
                onClose={() => setShowLinkModal(false)}
                onSaved={(updated) => {
                    onAccountUpdated(updated);
                    setShowLinkModal(false);
                    setIsFormOpen(false);
                }}
                currentAccount={account}
            />

            <RemovePayoutAccountModal
                isOpen={showRemoveModal}
                onClose={() => setShowRemoveModal(false)}
                onRemoved={() => {
                    onAccountUpdated(null);
                    setShowRemoveModal(false);
                    setIsFormOpen(false);
                }}
                onSetupNew={() => {
                    setShowRemoveModal(false);
                    setIsFormOpen(true);
                }}
                pendingOrders={pendingOrders}
                disputes={disputes}
                userType={userType}
            />
        </div>
    );
}
