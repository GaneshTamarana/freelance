"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { Download, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import * as htmlToImage from "html-to-image";
import jsPDF from "jspdf";
import NextImage from "next/image";

interface Props {
    order: {
        orderId: string;
        budget: string;
        projectTitle: string;
        clientName: string;
        freelancerName: string;
    };
    paymentInfo: {
        transactionId: string;
        completedAt: string;
        amount: number;
    };
    onClose: () => void;
    autoDownload?: boolean;
}

export default function ReceiptModal({ order, paymentInfo, onClose, autoDownload }: Props) {
    const receiptRef = useRef<HTMLDivElement>(null);
    const [isGenerating, setIsGenerating] = React.useState(false);
    const [isMobile, setIsMobile] = React.useState(false);

    React.useEffect(() => {
        setIsMobile(window.innerWidth < 640);
        const handleResize = () => {
            setIsMobile(window.innerWidth < 640);
        };
        window.addEventListener('resize', handleResize);

        // Disable background page scrolling when modal is active
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";

        return () => {
            window.removeEventListener('resize', handleResize);
            document.body.style.overflow = "";
            document.documentElement.style.overflow = "";
        };
    }, []);

    const handleDownload = async () => {
        if (!receiptRef.current) return;
        setIsGenerating(true);
        
        // Brief delay to allow state changes to settle
        await new Promise(resolve => setTimeout(resolve, 150));
        
        try {
            const dataUrl = await htmlToImage.toPng(receiptRef.current, {
                quality: 1.0,
                pixelRatio: 3,
                backgroundColor: "#ffffff",
                style: {
                    transform: 'scale(1)',
                    transformOrigin: 'top left'
                }
            });
            
            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });
            
            const img = document.createElement('img');
            img.src = dataUrl;
            
            await new Promise((resolve) => {
                img.onload = resolve;
            });
            
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (img.height * pdfWidth) / img.width;
            
            pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
            pdf.save(`FreelanceHub-Receipt-${order.orderId.substring(0, 8)}.pdf`);
        } catch (error) {
            console.error("Receipt generation failed:", error);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
            <div className="min-h-full w-full flex items-center justify-center p-4 sm:p-5">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full max-w-[540px] relative bg-white rounded-[24px] sm:rounded-[32px] shadow-[0px_50px_100px_-20px_rgba(0,0,0,0.08)] border border-slate-100 backdrop-blur-[10px] overflow-hidden"
                >
                    <div ref={receiptRef} className="w-full relative bg-white pb-3 sm:pb-6">
                        {/* FreelanceHub Logo Bookmark - Top Left */}
                        <div 
                            className="absolute top-0 left-6 sm:left-10 bg-[#0A1F44] rounded-b-xl sm:rounded-b-2xl flex items-center justify-center shadow-xl z-20 overflow-hidden"
                            style={isMobile ? {
                                width: '36px',
                                height: '42px',
                                left: '16px'
                            } : {
                                width: '56px',
                                height: '64px'
                            }}
                        >
                            <div 
                                className="relative"
                                style={isMobile ? { width: '24px', height: '24px' } : { width: '40px', height: '40px' }}
                            >
                                <NextImage 
                                    src="/freelancehub-icon.png" 
                                    alt="FreelanceHub" 
                                    fill
                                    className="object-contain"
                                />
                            </div>
                        </div>

                        {/* Payment Details Header */}
                        <div 
                            className="w-full pb-4 flex flex-col justify-start items-start gap-0.5"
                            style={isMobile ? {
                                paddingTop: '64px',
                                paddingLeft: '16px',
                                paddingRight: '16px'
                            } : {
                                paddingTop: '80px',
                                paddingLeft: '40px',
                                paddingRight: '40px'
                            }}
                        >
                            <div className="flex justify-start items-center gap-1.5 sm:gap-2 text-emerald-500">
                                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                <span 
                                    className="font-black font-['Manrope'] uppercase tracking-[0.2em]"
                                    style={isMobile ? { fontSize: '7.5px' } : { fontSize: '11px' }}
                                >
                                    Official Transaction Receipt
                                </span>
                            </div>
                            <h1 
                                className="text-[#0A1F44] font-black font-['Manrope'] leading-tight tracking-[-1px]"
                                style={isMobile ? { fontSize: '18px' } : { fontSize: '26px' }}
                            >
                                Payment Details
                            </h1>
                        </div>

                        {/* Transaction ID Info Box */}
                        <div 
                            className="bg-slate-100 border border-slate-100 flex flex-col justify-start items-start overflow-hidden"
                            style={isMobile ? {
                                marginLeft: '16px',
                                marginRight: '16px',
                                borderRadius: '14px'
                            } : {
                                marginLeft: '40px',
                                marginRight: '40px',
                                borderRadius: '24px'
                            }}
                        >
                            <div 
                                className="self-stretch bg-white border-b border-black/5 flex flex-col justify-start items-start gap-0.5"
                                style={isMobile ? { padding: '8px 12px' } : { padding: '12px 14px' }}
                            >
                                <span 
                                    className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                    style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                >
                                    Order ID
                                </span>
                                <span 
                                    className="text-[#0A1F44] font-black font-mono leading-none"
                                    style={isMobile ? { fontSize: '8.5px' } : { fontSize: '13px' }}
                                >
                                    {order.orderId}
                                </span>
                            </div>
                            <div 
                                className="self-stretch bg-white border-b border-black/5 flex flex-col justify-start items-start gap-0.5"
                                style={isMobile ? { padding: '8px 12px' } : { padding: '8px 14px' }}
                            >
                                <span 
                                    className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                    style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                >
                                    Completion Date
                                </span>
                                <span 
                                    className="text-[#0A1F44] font-black font-['Manrope'] leading-none"
                                    style={isMobile ? { fontSize: '8.5px' } : { fontSize: '13px' }}
                                >
                                    {paymentInfo.completedAt ? format(new Date(paymentInfo.completedAt), 'MMMM dd, yyyy') : 'April 07, 2026'}
                                </span>
                            </div>
                            <div 
                                className="self-stretch bg-white flex flex-col justify-start items-start gap-0.5"
                                style={isMobile ? { padding: '8px 12px' } : { padding: '8px 14px' }}
                            >
                                <span 
                                    className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                    style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                >
                                    Transaction ID
                                </span>
                                <span 
                                    className="text-[#0A1F44] font-black font-mono break-all w-full"
                                    style={isMobile ? { fontSize: '8.5px' } : { fontSize: '13px' }}
                                >
                                    {paymentInfo.transactionId}
                                </span>
                            </div>
                        </div>

                        {/* Parties and Project Section */}
                        <div 
                            className="border-t border-b border-slate-100 flex justify-start items-start gap-4 sm:gap-6"
                            style={isMobile ? {
                                margin: '12px 16px',
                                padding: '10px 0'
                            } : {
                                margin: '16px 40px',
                                padding: '14px 0'
                            }}
                        >
                            <div 
                                className="shrink-0 flex flex-col justify-start items-start gap-3 sm:gap-4"
                                style={isMobile ? { width: '105px' } : { width: '160px' }}
                            >
                                <div className="flex flex-col gap-1 w-full">
                                    <span 
                                        className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                        style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                    >
                                        Client
                                    </span>
                                    <span 
                                        className="text-[#0A1F44] font-black font-['Manrope'] leading-tight"
                                        style={isMobile ? { fontSize: '8.5px' } : { fontSize: '15px' }}
                                    >
                                        {order.clientName}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-1 w-full">
                                    <span 
                                        className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                        style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                    >
                                        Freelancer
                                    </span>
                                    <span 
                                        className="text-[#0A1F44] font-black font-['Manrope'] leading-tight"
                                        style={isMobile ? { fontSize: '8.5px' } : { fontSize: '15px' }}
                                    >
                                        {order.freelancerName}
                                    </span>
                                </div>
                            </div>
                            <div className="flex-1 min-w-0 pl-3 sm:pl-6 border-l border-slate-100 flex flex-col justify-start items-start gap-1.5">
                                <span 
                                    className="text-slate-500 font-black font-['Manrope'] uppercase tracking-widest"
                                    style={isMobile ? { fontSize: '6.5px' } : { fontSize: '10px' }}
                                >
                                    Project
                                </span>
                                <div 
                                    className="text-[#0A1F44] font-black font-['Manrope'] leading-normal break-words w-full tracking-tight"
                                    style={isMobile ? { fontSize: '8.5px' } : { fontSize: '15px' }}
                                >
                                    {order.projectTitle}
                                </div>
                            </div>
                        </div>

                        {/* Amount Section */}
                        <div 
                            className="w-full bg-[#F8FAFC]/85 flex justify-between items-center border-y border-slate-100"
                            style={isMobile ? {
                                padding: '10px 16px',
                                marginBottom: '10px'
                            } : {
                                padding: '14px 40px',
                                marginBottom: '16px'
                            }}
                        >
                            <div className="flex flex-col gap-0.5">
                                <span 
                                    className="text-slate-600 font-black font-['Manrope'] uppercase tracking-wider sm:tracking-[0.2em]"
                                    style={isMobile ? { fontSize: '6.5px' } : { fontSize: '11px' }}
                                >
                                    Total Amount Paid
                                </span>
                                <span 
                                    className="text-[#0A1F44] font-black font-['Manrope'] leading-none tracking-tighter"
                                    style={isMobile ? { fontSize: '18px' } : { fontSize: '26px' }}
                                >
                                    ₹{order.budget.replace(/[^0-9,]/g, '')}
                                </span>
                            </div>
                            <div className="flex flex-col items-end gap-1.5 sm:gap-2 text-right">
                                <div 
                                    className="bg-emerald-50 rounded-full flex items-center border border-emerald-100 shadow-sm"
                                    style={isMobile ? { padding: '2px 8px', gap: '4px' } : { padding: '6px 12px', gap: '6px' }}
                                >
                                    <CheckCircle2 
                                        className="text-emerald-500" 
                                        fill="currentColor" 
                                        fillOpacity={0.1}
                                        style={isMobile ? { width: '10px', height: '10px' } : { width: '14px', height: '14px' }}
                                    />
                                    <span 
                                        className="text-emerald-500 font-black font-['Manrope'] uppercase tracking-wider"
                                        style={isMobile ? { fontSize: '6.5px' } : { fontSize: '11px' }}
                                    >
                                        Verified
                                    </span>
                                </div>
                                <span 
                                    className="text-slate-600 font-black font-['Manrope'] uppercase tracking-normal sm:tracking-widest opacity-50"
                                    style={isMobile ? { fontSize: '5.5px' } : { fontSize: '10px' }}
                                >
                                    Escrow Release Standard
                                </span>
                            </div>
                        </div>

                        {/* Footer Disclaimer */}
                        <div 
                            className="w-full text-center"
                            style={isMobile ? { padding: '0 16px', marginTop: '10px', marginBottom: '6px' } : { padding: '0 48px', marginTop: '16px', marginBottom: '8px' }}
                        >
                            <p 
                                className="text-slate-500 font-bold font-['Manrope'] leading-relaxed tracking-normal"
                                style={isMobile ? { fontSize: '8px' } : { fontSize: '13px' }}
                            >
                                This document serves as an official proof of payment and project completion through the FreelanceHub platform.
                            </p>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div 
                        className="bg-slate-55 border-t border-slate-100 flex justify-center items-center gap-2 sm:gap-3"
                        style={isMobile ? { padding: '10px 16px' } : { padding: '16px 40px' }}
                    >
                        <button 
                            onClick={onClose}
                            className="flex-1 rounded-[10px] sm:rounded-[14px] bg-white border border-slate-200 text-slate-600 font-black font-['Manrope'] hover:bg-slate-50 transition-all flex items-center justify-center active:scale-95 cursor-pointer"
                            style={isMobile ? { height: '32px', fontSize: '8.5px', letterSpacing: '0.02em' } : { height: '48px', fontSize: '14px', letterSpacing: '0.05em' }}
                        >
                            Close
                        </button>
                        <button 
                            onClick={handleDownload}
                            disabled={isGenerating}
                            className="flex-1 rounded-[10px] sm:rounded-[14px] bg-gradient-to-r from-blue-600 via-indigo-600 to-fuchsia-600 text-white font-black font-['Manrope'] flex items-center justify-center gap-1.5 sm:gap-2.5 shadow-md shadow-indigo-100 hover:shadow-indigo-200 transition-all disabled:opacity-70 active:scale-95 overflow-hidden cursor-pointer"
                            style={isMobile ? { height: '32px', fontSize: '8.5px', letterSpacing: '0.02em' } : { height: '48px', fontSize: '14px', letterSpacing: '0.05em' }}
                        >
                            {isGenerating ? (
                                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <Download style={isMobile ? { width: '12px', height: '12px' } : { width: '16px', height: '16px' }} />
                                    <span>Download PDF</span>
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
