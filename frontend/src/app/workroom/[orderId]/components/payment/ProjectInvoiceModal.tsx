"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Printer, ReceiptText, ShieldCheck } from "lucide-react";

interface ProjectInvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    orderId: string;
    transactionId: string;
    projectTitle: string;
    amount: string;
    clientName: string;
    freelancerName: string;
    date: string;
}

export default function ProjectInvoiceModal({ 
    isOpen, 
    onClose, 
    orderId, 
    transactionId, 
    projectTitle, 
    amount,
    clientName,
    freelancerName,
    date
}: ProjectInvoiceModalProps) {
    const handlePrint = () => {
        window.print();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#0A1F44]/60 backdrop-blur-sm no-print"
                    />

                    {/* Modal Content */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="bg-white w-full max-w-[800px] max-h-[90vh] rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col z-10 print:shadow-none print:w-full print:max-w-none print:m-0 print:rounded-none"
                    >
                        {/* Header - Hidden in Print */}
                        <div className="p-8 border-b border-gray-100 flex items-center justify-between no-print">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                    <ReceiptText size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-[#0A1F44] tracking-tight">Project Invoice</h2>
                                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{orderId}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={handlePrint}
                                    className="h-12 px-6 bg-indigo-600 text-white rounded-xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-755 transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
                                >
                                    <Printer size={16} />
                                    Print Invoice
                                </button>
                                <button 
                                    onClick={onClose}
                                    className="w-12 h-12 rounded-xl bg-gray-55 text-gray-400 flex items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Invoice Body */}
                        <div id="printable-invoice" className="flex-1 overflow-y-auto p-12 custom-scrollbar print:overflow-visible print:p-0" data-lenis-prevent>
                            <div className="max-w-[100%] mx-auto space-y-12">
                                {/* Brand & Title */}
                                <div className="flex justify-between items-start">
                                    <div className="space-y-4">
                                        <img src="/freelancehub-logo.svg" alt="FreelanceHub Logo" className="h-10 object-contain" />
                                        <div className="space-y-1">
                                            <h1 className="text-4xl font-black text-[#0A1F44] tracking-tighter leading-none">OFFICIAL INVOICE</h1>
                                            <p className="text-gray-400 font-medium tracking-tight">Project: {projectTitle}</p>
                                        </div>
                                    </div>
                                    <div className="text-right space-y-2">
                                        <div className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-2">
                                            <ShieldCheck size={14} />
                                            Payment Verified
                                        </div>
                                        <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest leading-loose">
                                            Issue Date: {date}<br />
                                            Order Ref: {orderId}
                                        </p>
                                    </div>
                                </div>

                                {/* Participants Grid */}
                                <div className="grid grid-cols-2 gap-12 py-12 border-y border-gray-100">
                                    <div className="space-y-4">
                                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest border-b-2 border-indigo-100 pb-1">BILLED TO</span>
                                        <div>
                                            <h4 className="text-lg font-black text-[#0A1F44]">{clientName}</h4>
                                            <p className="text-[12px] font-medium text-gray-400">Verified Marketplace Client</p>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest border-b-2 border-emerald-100 pb-1">SERVICE PROVIDER</span>
                                        <div>
                                            <h4 className="text-lg font-black text-[#0A1F44]">{freelancerName}</h4>
                                            <p className="text-[12px] font-medium text-gray-400">Professional Freelancer</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Item Details */}
                                <div className="space-y-8">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-gray-100">
                                                <th className="py-4 text-[10px] font-black text-gray-300 uppercase tracking-widest">DESCRIPTION</th>
                                                <th className="py-4 text-[10px] font-black text-gray-300 uppercase tracking-widest text-right">SERVICE FEES</th>
                                                <th className="py-4 text-[10px] font-black text-gray-300 uppercase tracking-widest text-right">TOTAL</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr className="border-b border-gray-55">
                                                <td className="py-8">
                                                    <h5 className="font-black text-[#0A1F44] text-[13px]">{projectTitle}</h5>
                                                    <p className="text-[11px] text-gray-400 mt-1 font-medium">Digital Freelance Service Execution</p>
                                                </td>
                                                <td className="py-8 text-right font-bold text-gray-400 text-[13px]">₹0.00</td>
                                                <td className="py-8 text-right font-black text-[#0A1F44] text-[15px]">{amount}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* Summary */}
                                <div className="flex flex-col items-end pt-8">
                                    <div className="w-full max-w-[300px] space-y-4">
                                        <div className="flex justify-between items-center text-[12px] font-bold text-gray-400">
                                            <span>Project Subtotal</span>
                                            <span>{amount}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-[12px] font-bold text-gray-400">
                                            <span>Platform Fee (10%)</span>
                                            <span className="text-emerald-600 inline-flex items-center gap-1">
                                                + ₹{(parseFloat(amount.replace('₹', '').replace(',', '')) * 0.1).toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="h-px bg-gray-100 w-full my-2" />
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-black text-[#0A1F44] uppercase tracking-widest">Total Paid</span>
                                            <span className="text-2xl font-black text-[#0A1F44] tracking-tighter leading-none">
                                                ₹{(parseFloat(amount.replace('₹', '').replace(',', '')) * 1.1).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Transaction Footer */}
                                <div className="mt-16 p-8 bg-gray-55 rounded-3xl space-y-4 border border-gray-100 print:bg-white print:border-gray-200">
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">TRANSACTION HASH</span>
                                        <span className="text-[11px] font-mono text-gray-500 font-bold">{transactionId}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">PAYMENT STATUS</span>
                                        <span className="text-[11px] font-black text-emerald-600 uppercase tracking-widest">ESCROW_RELEASED_SUCCESS</span>
                                    </div>
                                </div>

                                {/* Legal Disclaimer */}
                                <div className="pt-12 text-center space-y-2 pb-8">
                                    <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest leading-loose">
                                        This is a computer-generated invoice and does not require a physical signature.<br />
                                        FreelanceHub acts as the escrow mediator for this freelance engagement.<br />
                                        Intellectual property rights are transferred upon final payment release.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
