"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
    Loader2, CheckCircle2, AlertCircle, 
    ArrowRight, ShoppingBag, ShieldCheck,
    CreditCard, RefreshCw
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";

function CheckoutPendingContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const orderId = searchParams.get("orderId");
    
    const [status, setStatus] = useState<"pending" | "success" | "failed">("pending");
    const [pollingCount, setPollingCount] = useState(0);

    useEffect(() => {
        if (!orderId) {
            router.push("/client/marketplace");
            return;
        }

        const poll = async () => {
            try {
                const order = await freelanceApi.getOrderDetails(orderId);
                // In my schema, isPaid or status changes
                if (order.isPaid || order.status !== 'pending_requirements') {
                    setStatus("success");
                    setTimeout(() => {
                        router.push(`/workroom/${order._id}`);
                    }, 3000);
                } else if (pollingCount > 10) {
                    // Stop polling after 30s
                    setStatus("failed");
                } else {
                    setPollingCount(prev => prev + 1);
                }
            } catch (err) {
            }
        };

        if (status === "pending") {
            const timer = setTimeout(poll, 3000);
            return () => clearTimeout(timer);
        }
    }, [orderId, pollingCount, status]);

    return (
        <div className="min-h-screen bg-[#F8F9FD] flex items-center justify-center p-6">
            <div className="max-w-xl w-full">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-[3rem] p-12 shadow-[0_8px_60px_rgba(0,0,0,0.03)] border border-black/[0.03] text-center"
                >
                    {status === "pending" && (
                        <>
                            <div className="w-24 h-24 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-600 mx-auto mb-10 relative">
                                <Loader2 className="w-10 h-10 animate-spin" />
                                <div className="absolute inset-0 border-4 border-indigo-600/10 border-t-indigo-600 rounded-[2.2rem] animate-[spin_3s_linear_infinite]" />
                            </div>
                            <h1 className="text-3xl font-black text-[#0A1F44] tracking-tighter mb-4">Verifying Payment...</h1>
                            <p className="text-gray-400 text-sm font-medium leading-relaxed mb-8">
                                Please don't refresh the page. We're currently confirming your secure escrow transaction with our payment partner.
                            </p>
                            <div className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-50 rounded-2xl text-[10px] font-black uppercase tracking-widest text-gray-400">
                                <ShieldCheck size={14} className="text-indigo-400" />
                                Secured by EDU-ESCROW Protocol
                            </div>
                        </>
                    )}

                    {status === "success" && (
                        <>
                            <div className="w-24 h-24 bg-emerald-50 rounded-[2rem] flex items-center justify-center text-emerald-500 mx-auto mb-10">
                                <CheckCircle2 className="w-12 h-12" />
                            </div>
                            <h1 className="text-3xl font-black text-[#0A1F44] tracking-tighter mb-4">Payment Confirmed!</h1>
                            <p className="text-gray-400 text-sm font-medium leading-relaxed mb-8">
                                Your funds are now held securely in escrow. Redirecting you to the workroom where you can share your requirements...
                            </p>
                            <button 
                                onClick={() => router.push(`/workroom/${orderId}`)}
                                className="w-full h-16 bg-emerald-500 text-white rounded-[20px] text-[11px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                            >
                                Go to Workroom
                                <ArrowRight size={16} />
                            </button>
                        </>
                    )}

                    {status === "failed" && (
                        <>
                            <div className="w-24 h-24 bg-rose-50 rounded-[2rem] flex items-center justify-center text-rose-500 mx-auto mb-10">
                                <AlertCircle className="w-12 h-12" />
                            </div>
                            <h1 className="text-3xl font-black text-[#0A1F44] tracking-tighter mb-4">Verification Timeout</h1>
                            <p className="text-gray-400 text-sm font-medium leading-relaxed mb-8">
                                We're having trouble confirming your payment. This might be due to network delays. Don't worry, your order is saved.
                            </p>
                            <div className="flex flex-col gap-4">
                                <button 
                                    onClick={() => setStatus("pending")}
                                    className="w-full h-16 bg-[#0A1F44] text-white rounded-[20px] text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                                >
                                    <RefreshCw size={16} />
                                    Retry Polling
                                </button>
                                <button 
                                    onClick={() => router.push("/client/dashboard")}
                                    className="w-full h-16 bg-gray-100 text-gray-500 rounded-[20px] text-[11px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                                >
                                    View My Orders
                                </button>
                            </div>
                        </>
                    )}
                </motion.div>
            </div>
        </div>
    );
}

export default function CheckoutPendingPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center bg-[#FBFCFF]">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                </div>
            }
        >
            <CheckoutPendingContent />
        </Suspense>
    );
}
