"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, Lock, Loader2, CreditCard, ChevronRight, Info, RotateCw } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface ClientPaymentViewProps {
    orderId: string;
    totalAmount: string;
    onStatusChange: () => void;
}

type PaymentMethod = "card" | "upi" | "netbanking" | "wallet";

export default function ClientPaymentView({ orderId, totalAmount, onStatusChange }: ClientPaymentViewProps) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [paymentFailed, setPaymentFailed] = useState(false);

    useEffect(() => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        document.body.appendChild(script);
        return () => {
            if (document.body.contains(script)) {
                document.body.removeChild(script);
            }
        };
    }, []);

    const handlePayment = async () => {
        setIsProcessing(true);
        setPaymentFailed(false);
        try {
            // 1. Initialize Razorpay session for this specific order
            const sessionData = await freelanceApi.initializeOrderPayment(orderId);

            // Handle Dev/Mock mode when Razorpay credentials fail or are placeholder
            if (sessionData.isMock) {
                toast.info("Processing test payment (Dev Mode)...");
                const mockPaymentId = `pay_mock_${Date.now()}`;
                const mockSignature = `developer_bypass`;
                await freelanceApi.verifyFreelancePayment({
                    razorpay_order_id: sessionData.id,
                    razorpay_payment_id: mockPaymentId,
                    razorpay_signature: mockSignature,
                    orderId: sessionData.id 
                });
                toast.success("Payment successful! Project is now active.");
                onStatusChange();
                setIsProcessing(false);
                return;
            }

            // 2. Configure Razorpay options
            const options = {
                key: sessionData.key_id,
                amount: sessionData.amount,
                currency: sessionData.currency,
                name: "Eduprova Freelance",
                description: `Escrow Funding: ${sessionData.description}`,
                order_id: sessionData.id,
                config: {
                    display: {
                        defaultBlock: 'card'
                    }
                },
                handler: async (response: any) => {
                    try {
                        setIsProcessing(true);
                        // 3. Verify on backend
                        await freelanceApi.verifyFreelancePayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                            orderId: sessionData.id 
                        });
                        
                        toast.success("Payment successful! Project is now active.");
                        onStatusChange();
                    } catch (e: any) {
                        setPaymentFailed(true);
                        toast.error("Payment verification failed. Please try again.");
                    } finally {
                        setIsProcessing(false);
                    }
                },
                theme: { color: "#4F46E5" },
                modal: {
                    ondismiss: () => setIsProcessing(false)
                }
            };

            const rzp = new (window as any).Razorpay(options);
            rzp.open();
        } catch (error: any) {
            setPaymentFailed(true);
            toast.error(error.response?.data?.message || "Failed to initiate payment.");
            setIsProcessing(false);
        }
    };

    return (
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${paymentFailed ? 'bg-rose-50 text-rose-500' : 'bg-emerald-50 text-emerald-600'}`}>
                    {paymentFailed ? <CreditCard size={18} /> : <ShieldCheck size={18} />}
                </div>
                <div>
                    <h3 className="text-[12.5px] font-bold text-slate-800 tracking-tight leading-tight">
                        {paymentFailed ? "Payment Failed" : "Fund Escrow"}
                    </h3>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Status: Accepted by Seller</p>
                </div>
            </div>

            <div className={`p-4 rounded-xl border ${paymentFailed ? 'bg-rose-50/30 border-rose-100/30' : 'bg-emerald-50/20 border-emerald-100/30'}`}>
                <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center text-[10.5px] font-medium text-slate-600">
                        <span>Project Budget</span>
                        <span className="font-bold text-slate-800">₹{Math.round(parseFloat(totalAmount.replace('₹', '').replace(',', '')) / 1.1).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10.5px] font-medium text-slate-600">
                        <span>Platform Fee (10%)</span>
                        <span className="font-bold text-slate-800">₹{Math.round(parseFloat(totalAmount.replace('₹', '').replace(',', '')) - (parseFloat(totalAmount.replace('₹', '').replace(',', '')) / 1.1)).toLocaleString()}</span>
                    </div>
                    <div className="h-px bg-slate-200/40 my-1" />
                    <div className="flex justify-between items-center">
                        <span className={`text-[11px] font-bold ${paymentFailed ? 'text-rose-600' : 'text-slate-700'}`}>
                            Total to Fund
                        </span>
                        <span className="text-xl font-extrabold text-slate-900 leading-none">
                            {totalAmount}
                        </span>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <button
                    onClick={handlePayment}
                    disabled={isProcessing}
                    className={`w-full h-11 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.99] disabled:opacity-70 cursor-pointer ${paymentFailed ? 'bg-slate-900 hover:bg-slate-800' : 'bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-95 shadow-indigo-500/15'}`}
                >
                    {isProcessing ? (
                        <><Loader2 size={15} className="animate-spin" /> Processing...</>
                    ) : (
                        <>{paymentFailed ? <RotateCw size={13} /> : <Lock size={13} />} {paymentFailed ? "Retry Payment" : "Pay & Start Project"} <ChevronRight size={15} /></>
                    )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-500 select-none">
                    <ShieldCheck size={12} className="text-emerald-500" />
                    100% Secure Transaction
                </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 bg-blue-50/20 rounded-xl border border-blue-100/30">
                <Info size={14} className="text-blue-500 shrink-0 mt-0.5" />
                <p className="text-[10px] font-medium text-slate-600 leading-normal">
                    Funds will only be released to the freelancer once you approve the final delivery or milestones.
                </p>
            </div>
        </div>
    );
}
