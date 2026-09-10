"use client";

import React, { useState } from "react";
import { useWorkroomStore } from "../../store/workroomStore";
import { downloadFile } from "@/lib/utils";
import { CheckCircle2, RotateCcw, ShieldCheck, AlertTriangle, Clock, FileText, ExternalLink, Maximize2 } from "lucide-react";
import { motion } from "framer-motion";
import EscrowReleaseModal from "./EscrowReleaseModal";
import DeliveryPreviewModal from "./DeliveryPreviewModal";

interface Props {
    onSuccess?: () => void;
}

function formatTimeRemaining(deliveredAt?: string | Date): string {
    if (!deliveredAt) return '3d 0h';
    const autoAcceptMs = 3 * 24 * 60 * 60 * 1000;
    const remaining = new Date(deliveredAt).getTime() + autoAcceptMs - Date.now();
    if (remaining <= 0) return 'imminent';
    const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
    const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    return `${days}d ${hours}h`;
}

/** Derives the allowed revisions from packageType when the backend field is missing */
function getRevisionsAllowed(order: any): number {
    if (order?.revisionsAllowed != null) return order.revisionsAllowed;
    const pkg = (order?.packageType || '').toLowerCase();
    if (pkg === 'premium') return 999;   // Unlimited
    if (pkg === 'standard') return 3;
    return 1; // basic (default)
}

export default function DeliveryReviewView({ onSuccess }: Props) {
    const { order, setShowRevisionModal } = useWorkroomStore();
    const revisionsAllowed = getRevisionsAllowed(order);
    const revisionsUsed = order?.revisionsUsed || 0;
    const revisionsLeft = revisionsAllowed >= 999 ? '∞' : `${revisionsAllowed - revisionsUsed}`;
    const isUnlimited = revisionsAllowed >= 999;
    const [showReleaseModal, setShowReleaseModal] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewName, setPreviewName] = useState<string>("");

    // Find active milestone or completed one if we're in completed state
    const isCompleted = order?.status === 'completed';
    const activeMilestone = order?.milestones.find(m => m.status === 'delivered') || 
                          order?.milestones.find(m => m.status === 'in-progress') ||
                          (isCompleted ? order?.milestones[order.milestones.length - 1] : null);

    if (!activeMilestone && !isCompleted) return null;

    return (
        <motion.div 
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`font-plus-jakarta relative overflow-hidden rounded-2xl p-4 sm:p-5 border shadow-sm flex flex-col gap-4 group transition-all ${
                isCompleted 
                    ? 'bg-gradient-to-br from-emerald-50/80 via-teal-50/30 to-emerald-50/10 border-emerald-200/70' 
                    : 'bg-gradient-to-br from-amber-50/80 via-orange-50/30 to-amber-50/10 border-amber-200/70'
            }`}
        >
            {/* Ambient Accent Blur */}
            <div className={`absolute -top-16 -right-16 w-36 h-36 rounded-full blur-2xl pointer-events-none ${
                isCompleted ? 'bg-emerald-300/20' : 'bg-orange-300/20'
            }`} />

            {/* 1. Header Row */}
            <div className="flex items-center justify-between gap-2 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                        isCompleted 
                            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white' 
                            : 'bg-gradient-to-br from-orange-500 to-amber-500 text-white'
                    }`}>
                        {isCompleted ? <CheckCircle2 size={18} /> : <ShieldCheck size={18} />}
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                        <span className={`text-[9.5px] font-bold uppercase tracking-wider leading-none ${
                            isCompleted ? 'text-emerald-700' : 'text-orange-600'
                        }`}>
                            {isCompleted ? 'Project Completed' : 'Pending Review'}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight mt-0.5 whitespace-nowrap">
                            {isCompleted ? 'Deliverables Secured' : 'Review Milestone'}
                        </h3>
                    </div>
                </div>

                {!isCompleted && activeMilestone?.amount && (
                    <div className="px-2.5 py-1 bg-white/90 backdrop-blur-md rounded-xl border border-amber-200/80 flex flex-col items-end shrink-0 shadow-2xs">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-0.5">FUNDS SECURED</span>
                        <span className="text-xs sm:text-sm font-extrabold text-slate-900 leading-none tracking-tight">
                            ₹{(typeof activeMilestone.amount === 'number'
                                ? activeMilestone.amount
                                : Number(String(activeMilestone.amount || '').replace(/[^0-9.]/g, '')) || 0
                            ).toLocaleString('en-IN')}
                        </span>
                    </div>
                )}
            </div>

            {/* 2. Section Heading & 3. Alert Pill */}
            <div className="relative z-10 flex flex-col gap-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    {isCompleted ? 'Project Assets' : 'Milestone Deliverables'}
                </h4>
                
                {!isCompleted && (
                    <div className="px-2.5 py-0.5 bg-amber-100/70 border border-amber-200 rounded-full flex items-center gap-1.5 w-fit shadow-2xs">
                        <Clock size={11} className="text-amber-700 shrink-0" />
                        <span className="text-[9.5px] font-bold text-amber-900 uppercase tracking-wider">
                            AUTO-ACCEPTS: {formatTimeRemaining(order?.deliveredAt)}
                        </span>
                    </div>
                )}

                {/* Freelancer Delivery Note */}
                {order?.deliveryNote && (
                    <div className="mt-0.5 p-2.5 bg-white/90 backdrop-blur-md rounded-xl border border-amber-200/70 text-[11.5px] leading-relaxed italic text-slate-700">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-amber-700 block not-italic mb-0.5">Freelancer Note</span>
                        "{order.deliveryNote}"
                    </div>
                )}

                {/* 4. File Card Panel */}
                {((order?.deliveryFiles?.length || 0) > 0 || order?.deliveryUrl) && (
                    <div className="mt-0.5 bg-slate-50/90 backdrop-blur-md rounded-xl p-3 border border-slate-200/80 shadow-2xs space-y-2">
                        <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block">
                            SHARED FILES & DELIVERABLES
                        </span>

                        <div className="space-y-1.5">
                            {order?.deliveryFiles && order.deliveryFiles.length > 0 ? (
                                order.deliveryFiles.map((file, i) => (
                                    <div key={i} className="flex items-center gap-2 w-full min-w-0">
                                        <button 
                                            onClick={() => downloadFile(file.url, file.name)}
                                            className="flex-1 min-w-0 flex items-center gap-2.5 p-2 bg-white hover:bg-amber-50/70 rounded-lg border border-slate-200/80 hover:border-amber-300 transition-all text-left cursor-pointer group overflow-hidden shadow-2xs"
                                        >
                                            <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                                                isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                            }`}>
                                                <FileText size={15} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-[11.5px] font-bold text-slate-800 truncate group-hover:text-amber-950">{file.name}</div>
                                                <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">{file.size}</div>
                                            </div>
                                            <ExternalLink size={13} className="text-slate-400 group-hover:text-amber-700 shrink-0 mr-1 transition-colors" />
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setPreviewUrl(file.url);
                                                setPreviewName(file.name);
                                            }}
                                            className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 hover:border-amber-300 flex items-center justify-center shrink-0 hover:bg-amber-50/60 text-slate-500 hover:text-amber-800 transition-all cursor-pointer shadow-2xs"
                                            title="Quick Preview"
                                        >
                                            <Maximize2 size={13} />
                                        </button>
                                    </div>
                                ))
                            ) : order?.deliveryUrl ? (
                                <button 
                                    onClick={() => downloadFile(order.deliveryUrl!, "Final_Deliverables.zip")}
                                    className="w-full flex items-center gap-2.5 p-2 bg-white hover:bg-amber-50/70 rounded-lg border border-slate-200/80 hover:border-amber-300 transition-all text-left cursor-pointer group overflow-hidden shadow-2xs"
                                >
                                    <div className="w-7 h-7 rounded-md bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                        <FileText size={15} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-[11.5px] font-bold text-slate-800 truncate group-hover:text-amber-950">Final_Deliverables.zip</div>
                                        <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">LIFETIME ACCESS</div>
                                    </div>
                                    <ExternalLink size={13} className="text-slate-400 group-hover:text-amber-700 shrink-0 mr-1 transition-colors" />
                                </button>
                            ) : null}
                        </div>
                    </div>
                )}
            </div>

            {/* 5. Primary & 6. Secondary Action Buttons Section */}
            {!isCompleted ? (
                <div className="relative z-10 flex flex-col gap-2 pt-0.5">
                    {/* 5. Primary Action Button */}
                    <button 
                        onClick={() => setShowReleaseModal(true)}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <CheckCircle2 size={15} />
                        <span>APPROVE & FUND</span>
                    </button>
                    
                    {/* 6. Secondary Action Button */}
                    <button 
                        onClick={() => setShowRevisionModal(true)}
                        className="w-full py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-amber-300 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs active:scale-[0.98]"
                    >
                        <RotateCcw size={14} className="text-amber-600" />
                        <span>REQUEST REVISION ({isUnlimited ? 'UNLIMITED' : `${revisionsLeft} LEFT`})</span>
                    </button>
                </div>
            ) : (
                <div className="flex items-center gap-2 p-3 bg-emerald-500/10 rounded-xl border border-emerald-200/80 relative z-10 text-emerald-900 text-xs font-bold">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <span>Your transaction is finalized and files are secured.</span>
                </div>
            )}

            {/* Modals */}
            {showReleaseModal && activeMilestone && (
              <EscrowReleaseModal
                isOpen={showReleaseModal}
                onClose={() => setShowReleaseModal(false)}
                onSuccess={onSuccess}
                milestone={activeMilestone as any}
              />
            )}

            <DeliveryPreviewModal 
                isOpen={!!previewUrl} 
                onClose={() => setPreviewUrl(null)} 
                url={previewUrl || ""} 
                fileName={previewName}
            />
        </motion.div>
    );
}
