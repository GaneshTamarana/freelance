import React, { useState } from "react";
import { Clock, Info, XCircle, Loader2 } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface AwaitingSellerAcceptancePanelProps {
    orderId: string;
    onStatusChange: () => void;
}

export default function AwaitingSellerAcceptancePanel({ orderId, onStatusChange }: AwaitingSellerAcceptancePanelProps) {
    const [isCancelling, setIsCancelling] = useState(false);

    const handleCancel = async () => {
        if (!confirm("Are you sure you want to cancel this request?")) return;
        
        setIsCancelling(true);
        try {
            await freelanceApi.cancelOrderRequest(orderId);
            toast.success("Project request cancelled.");
            onStatusChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to cancel request.");
        } finally {
            setIsCancelling(false);
        }
    };

    return (
        <div className="bg-white dark:bg-zinc-950 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-zinc-800 shadow-2xs flex flex-col gap-4 overflow-hidden">
            {/* Header: Icon & Status Title */}
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/40 shadow-2xs">
                    <Clock size={20} />
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Request Sent</h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">Pending Acceptance</p>
                    </div>
                </div>
            </div>

            {/* Description Banner */}
            <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-100/80 dark:border-emerald-900/30">
                <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    Your request was sent to the freelancer. They have <span className="font-bold text-emerald-700 dark:text-emerald-400">24 hours</span> to review and accept the proposal before it expires.
                </p>
            </div>

            {/* Actions & Explanatory Info */}
            <div className="flex flex-col gap-3">
                <button
                    onClick={handleCancel}
                    disabled={isCancelling}
                    className="w-full h-9 px-4 border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 bg-transparent hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                >
                    {isCancelling ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
                    <span>{isCancelling ? "Cancelling..." : "Cancel Request"}</span>
                </button>

                <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-100/60 dark:border-blue-900/30 flex items-start gap-2.5">
                    <Info size={15} className="text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-[11px] font-medium text-blue-700 dark:text-blue-300 leading-relaxed">
                        You can cancel your request anytime before acceptance. No funds have been deducted.
                    </p>
                </div>
            </div>
        </div>
    );
}
