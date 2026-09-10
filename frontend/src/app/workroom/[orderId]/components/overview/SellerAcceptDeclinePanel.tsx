"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle, Info, Loader2, Send } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface SellerAcceptDeclinePanelProps {
    orderId: string;
    projectTitle: string;
    description: string;
    clientName: string;
    clientAvatar: string;
    clientBio?: string;
    clientCreatedAt?: string;
    onStatusChange: () => void;
}

export default function SellerAcceptDeclinePanel({ 
    orderId, projectTitle, description, clientName, clientAvatar, clientBio, clientCreatedAt, onStatusChange 
}: SellerAcceptDeclinePanelProps) {
    const [isAccepting, setIsAccepting] = useState(false);
    const [isDeclining, setIsDeclining] = useState(false);

    const handleAccept = async () => {
        setIsAccepting(true);
        try {
            await freelanceApi.acceptOrder(orderId);
            toast.success("Project proposal accepted!");
            onStatusChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to accept order.");
        } finally {
            setIsAccepting(false);
        }
    };

    const handleDecline = async () => {
        setIsDeclining(true);
        try {
            await freelanceApi.declineOrder(orderId);
            toast.info("Project proposal declined.");
            onStatusChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to decline order.");
        } finally {
            setIsDeclining(false);
        }
    };

    const clientInitials = clientName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "C";

    return (
        <div className="bg-white rounded-[32px] p-8 border border-black/[0.03] shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col gap-8">
            <div className="flex flex-col gap-4 p-5 bg-gray-55/50 rounded-2xl border border-gray-100/50 group">
                <div className="flex items-center gap-4">
                    {clientAvatar ? (
                        <img 
                            src={clientAvatar} 
                            alt={clientName} 
                            className="w-12 h-12 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform" 
                        />
                    ) : (
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white text-sm font-black group-hover:scale-105 transition-transform shadow-sm">
                            {clientInitials}
                        </div>
                    )}
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1.5">Requesting Client</span>
                        <h4 className="text-sm font-black text-[#0A1F44] tracking-tight">{clientName}</h4>
                        {clientCreatedAt && (
                            <span className="text-[9px] font-bold text-gray-300 uppercase mt-0.5 tracking-wider">
                                Joined {new Date(clientCreatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                            </span>
                        )}
                    </div>
                </div>
                {clientBio && (
                    <p className="text-[11px] font-medium text-gray-405 leading-relaxed italic border-t border-gray-100/50 pt-3 mt-1">
                        "{clientBio.length > 100 ? clientBio.slice(0, 100) + '...' : clientBio}"
                    </p>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Info size={14} className="text-indigo-500" />
                    <span className="text-[11px] font-black text-[#0A1F44] uppercase tracking-widest">Project Brief</span>
                </div>
                <div className="p-6 bg-indigo-50/30 rounded-3xl border border-indigo-100/50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-[0.03] rotate-12">
                        <Send size={80} />
                    </div>
                    <h5 className="text-[13px] font-black text-indigo-950 mb-3 tracking-snug">{projectTitle}</h5>
                    <p className="text-[12px] font-medium text-indigo-800 leading-relaxed whitespace-pre-wrap italic opacity-80">
                        "{description || "No specific requirements provided by the client."}"
                    </p>
                </div>
            </div>

            <div className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 flex items-start gap-4">
                <div className="w-8 h-8 rounded-xl bg-emerald-505 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 size={16} />
                </div>
                <div className="space-y-1">
                    <p className="text-[12px] font-bold text-emerald-900 leading-none">Review requirements carefully.</p>
                    <p className="text-[11px] font-medium text-emerald-600/80 leading-relaxed">
                        By accepting, you agree to deliver the work as described.
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <button
                    onClick={handleAccept}
                    disabled={isAccepting || isDeclining}
                    className="h-14 bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-755 hover:shadow-indigo-300 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer"
                >
                    {isAccepting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} className="group-hover:scale-110 transition-transform" />}
                    Accept & Propose Pay
                </button>
                <button
                    onClick={handleDecline}
                    disabled={isAccepting || isDeclining}
                    className="h-14 border border-rose-100 bg-white text-rose-505 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-rose-50 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer"
                >
                    {isDeclining ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} className="group-hover:scale-110 transition-transform" />}
                    Decline Request
                </button>
            </div>
        </div>
    );
}
