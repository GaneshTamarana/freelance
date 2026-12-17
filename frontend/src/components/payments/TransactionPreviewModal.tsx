"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { 
    Wallet, Download, X, ShieldCheck, Check, Loader2, ArrowUpRight, 
    Smartphone, Landmark, RefreshCcw, CreditCard, Clock, FileText 
} from "lucide-react";
import { toast } from "sonner";

export interface TransactionData {
    _id: string;
    amount: number;
    createdAt?: string | Date;
    description?: string;
    type?: string;
    status?: string;
    isCleared?: boolean;
    orderId?: any;
    payoutId?: string;
    payoutAccount?: any;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    transaction: TransactionData | null;
    type?: 'transaction' | 'dispute';
    payoutAccount?: any;
}

export async function downloadReceiptFile(item: TransactionData, type: 'transaction' | 'dispute' = 'transaction', payoutAccount?: any) {
    const isTx = type === 'transaction';
    const dateFormatted = new Date(item.createdAt || Date.now()).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    const itemId = isTx 
        ? (item.orderId?.orderId || item.payoutId || item._id?.slice(-8).toUpperCase() || "3ED7AF3E")
        : (item.orderId?.orderId?.substring(0, 8).toUpperCase() || item._id?.slice(-8).toUpperCase() || "DISPUTE");
    
    const amountStr = isTx ? `₹${Math.abs(item.amount || 0).toLocaleString()}` : `₹${(item.orderId?.totalAmount || 0).toLocaleString()}`;
    const descStr = isTx ? (item.description || "Escrow Funded Transaction") : (item.orderId?.projectTitle || "Refund Case");
    const statusStr = isTx 
        ? (item.status === 'Available' || item.isCleared || item.status === 'completed' ? "COMPLETED" : "PENDING")
        : (item.status?.replace(/_/g, ' ').toUpperCase() || "OPEN");

    const receiptContent = `======================================================
                 FREELANCEHUB PAYMENT RECEIPT
======================================================
Receipt Date:     ${dateFormatted}
Transaction ID:   ${itemId}
Type:             ${isTx ? (item.type || 'WITHDRAWAL/PAYMENT').toUpperCase() : 'REFUND CASE'}
Status:           ${statusStr}

DETAILS
------------------------------------------------------
Description:      ${descStr}
Amount:           ${amountStr}
Currency:         INR (₹)
Escrow Status:    Verified & Protected by FreelanceHub Escrow

PAYOUT METHOD & ACCOUNT
------------------------------------------------------
Linked Payout:    ${payoutAccount ? (payoutAccount.accountType === 'bank' ? `Bank Account (${payoutAccount.bankName || 'Linked Bank'})` : `UPI ID (${payoutAccount.upiId || payoutAccount.upi})`) : 'FreelanceHub Escrow Wallet'}
Clearance:        5-Day Holding Period

======================================================
Thank you for using FreelanceHub Platform!
Support: support@freelancehub.com | https://freelancehub.com
======================================================`;

    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FreelanceHub_Receipt_${itemId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export default function TransactionPreviewModal({
    isOpen,
    onClose,
    transaction,
    type = 'transaction',
    payoutAccount
}: Props) {
    const [mounted, setMounted] = useState(false);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    if (!isOpen || !transaction || !mounted) return null;

    const isTx = type === 'transaction';
    const isCredit = isTx ? (transaction.amount >= 0) : false;
    const dateFormatted = new Date(transaction.createdAt || Date.now()).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    const itemId = isTx 
        ? (transaction.orderId?.orderId || transaction.payoutId || transaction._id?.slice(-8).toUpperCase() || "3ED7AF3E")
        : (transaction.orderId?.orderId?.substring(0, 8).toUpperCase() || transaction._id?.slice(-8).toUpperCase() || "DISPUTE");

    const amountVal = isTx ? Math.abs(transaction.amount || 0) : (transaction.orderId?.totalAmount || 0);

    const handleDownload = async () => {
        setDownloading(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 400));
            await downloadReceiptFile(transaction, type, payoutAccount);
            toast.success(`Receipt for #${itemId} downloaded successfully!`);
        } catch {
            toast.error("Failed to generate receipt. Please try again.");
        } finally {
            setDownloading(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-[min(448px,95vw)] p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
                {/* Top Title Bar */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
                            {type === 'transaction' ? <Wallet size={18} /> : <RefreshCcw size={18} className="text-rose-500" />}
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                                {isTx ? "Transaction Preview" : "Refund Case Details"}
                            </h3>
                            <p className="text-[11px] font-mono font-semibold text-slate-400">
                                ID: {itemId}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Amount Highlight Box */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-center space-y-1.5">
                    <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isCredit ? "text-emerald-600" : isTx ? "text-slate-900" : "text-rose-600"}`}>
                        {isTx ? (isCredit ? "+" : "-") : ""}₹{amountVal.toLocaleString()}
                    </span>
                    <div>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isTx && (transaction.status === 'Available' || transaction.isCleared || transaction.status === 'completed')
                                ? "bg-emerald-100/80 text-emerald-700 border border-emerald-200"
                                : "bg-amber-100/80 text-amber-700 border border-amber-200"
                        }`}>
                            {isTx ? (transaction.status === 'Available' || transaction.isCleared || transaction.status === 'completed' ? "COMPLETED" : "PENDING") : (transaction.status?.replace(/_/g, ' ').toUpperCase() || "OPEN")}
                        </span>
                    </div>
                </div>

                {/* Key Details Grid */}
                <div className="space-y-3 text-xs border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-500">Date &amp; Time</span>
                        <span className="font-bold text-slate-800">{dateFormatted}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                        <span className="font-medium text-slate-500 shrink-0">Description</span>
                        <span className="font-semibold text-slate-800 text-right truncate">
                            {isTx ? (transaction.description || "Escrow Funded Transaction") : (transaction.orderId?.projectTitle || "Refund Case")}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-500">Transaction Type</span>
                        <span className="font-semibold text-slate-800 uppercase text-[11px]">
                            {isTx ? (transaction.type === 'seller_payout' ? "PAYMENT RECEIVED" : transaction.type === 'platform_fee' ? "PLATFORM FEE" : "WITHDRAWAL") : "REFUND CASE"}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-500">Escrow Guarantee</span>
                        <span className="font-bold text-emerald-600 flex items-center gap-1">
                            <ShieldCheck size={14} /> Verified &amp; Protected
                        </span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={downloading}
                        className="flex-1 h-10 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                    >
                        {downloading ? (
                            <>
                                <Loader2 size={14} className="animate-spin" />
                                Downloading...
                            </>
                        ) : (
                            <>
                                <Download size={14} /> Download Receipt
                            </>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-10 min-h-[44px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
