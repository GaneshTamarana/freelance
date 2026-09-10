"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { useWorkroomStore } from "../../store/workroomStore";
import FileUploadBox from "../common/FileUploadBox";
import { useFileUpload } from "../../hooks/useFileUpload";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

import { useQueryClient } from "@tanstack/react-query";

interface SubmitDeliveryModalProps {
    onSuccess?: () => void;
}

export default function SubmitDeliveryModal({ onSuccess }: SubmitDeliveryModalProps = {}) {
    const { isSubmittingDelivery, setSubmittingDelivery, order } = useWorkroomStore();
    const { files, handleFileChange, removeFile, clearFiles } = useFileUpload();
    const [note, setNote] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const queryClient = useQueryClient();

    const activeMilestone = (order?.milestones as any[] | undefined)?.find(m => m.status === 'in-progress');
    const milestoneAmount = activeMilestone?.amount != null
        ? (typeof activeMilestone.amount === 'number' ? `₹${Number(activeMilestone.amount).toLocaleString('en-IN')}` : String(activeMilestone.amount))
        : (order as any)?.budget || "";

    const handleSubmit = async () => {
        if (!order?._id || files.length === 0) return;
        setIsProcessing(true);
        
        try {
            // 1. Upload all files (uses delivery endpoint that accepts any file type)
            const uploadedAttachments = await Promise.all(
                files.map(async (file) => {
                    const uploadRes = await freelanceApi.uploadDeliveryFile(file);
                    return {
                        name: file.name,
                        url: uploadRes.url,
                        size: (file.size / 1024 / 1024).toFixed(2) + " MB",
                        type: file.type || "file"
                    };
                })
            );

            // 2. Submit delivery with ALL attachments
            const res = await freelanceApi.submitDelivery(order._id, {
                note,
                deliveryUrl: uploadedAttachments[0]?.url || "", // Primary URL for backward compatibility
                attachments: uploadedAttachments
            });

            // 3. Dynamically update Zustand store immediately so card flips to AwaitingApprovalView
            useWorkroomStore.setState((state) => ({
                order: state.order ? {
                    ...state.order,
                    status: (res as any)?.status || "under_review",
                    deliveryNote: note,
                    deliveryUrl: uploadedAttachments[0]?.url || "",
                    deliveryFiles: uploadedAttachments,
                    deliveredAt: new Date().toISOString(),
                } : null
            }));

            // 4. Invalidate relevant queries
            queryClient.invalidateQueries({ queryKey: ['order', order._id] });
            if (order.orderId) {
                queryClient.invalidateQueries({ queryKey: ['order', order.orderId] });
            }
            queryClient.invalidateQueries({ queryKey: ['seller-orders'] });
            queryClient.invalidateQueries({ queryKey: ['client-orders'] });

            toast.success("Milestone delivery submitted successfully!");

            // 5. UI Cleanup
            setSubmittingDelivery(false);
            clearFiles();
            setNote("");

            if (onSuccess) {
                onSuccess();
            }
        } catch (err: any) {
            console.error("Submission failed:", err);
            toast.error(err?.response?.data?.message || err?.message || "Failed to submit delivery");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <AnimatePresence>
            {isSubmittingDelivery && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isProcessing && setSubmittingDelivery(false)}
                        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
                    />
                    
                    {/* Modal Dialog */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 15 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="relative w-full max-w-xl md:max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-zinc-800 flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3.5rem)] overflow-hidden font-plus-jakarta z-10 my-auto"
                    >
                        {/* Header */}
                        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-white dark:bg-zinc-900">
                            <div className="flex flex-col gap-1 min-w-0 pr-3">
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
                                    Submit Milestone Delivery
                                </h2>
                                {activeMilestone && (
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-900/50 truncate">
                                            {activeMilestone.title}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <button 
                                type="button"
                                onClick={() => !isProcessing && setSubmittingDelivery(false)}
                                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700 hover:text-slate-800 dark:hover:text-zinc-100 flex items-center justify-center transition-all cursor-pointer shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar bg-white dark:bg-zinc-900">
                            {/* Deliverables Upload */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                                    Upload Deliverables <span className="text-rose-500">*</span>
                                </label>
                                <FileUploadBox 
                                    files={files} 
                                    onFileChange={handleFileChange} 
                                    onRemoveFile={removeFile} 
                                />
                            </div>

                            {/* Submission Note */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                                    Submission Note <span className="text-slate-400 font-normal">(Optional)</span>
                                </label>
                                <textarea 
                                    placeholder="Add a detailed message for the client about what you've delivered..."
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    className="w-full min-h-[90px] sm:min-h-[110px] bg-slate-50/70 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3.5 text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-none leading-relaxed"
                                />
                            </div>

                            {/* Milestone Payment Notice Banner */}
                            <div className="flex items-start gap-3 p-3.5 bg-emerald-50/80 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                                <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                <p className="text-xs font-medium leading-relaxed">
                                    Once submitted, the client will review your deliverables and release the escrow payment of <span className="font-bold">{milestoneAmount}</span> for this milestone.
                                </p>
                            </div>
                        </div>

                        {/* Sticky Footer */}
                        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 flex items-center justify-end gap-3 shrink-0">
                            <button 
                                type="button"
                                onClick={() => setSubmittingDelivery(false)}
                                disabled={isProcessing}
                                className="h-10 sm:h-11 px-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-sm font-bold hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button 
                                type="button"
                                onClick={handleSubmit}
                                disabled={files.length === 0 || isProcessing}
                                className={`h-10 sm:h-11 px-6 rounded-xl text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                                    files.length === 0 || isProcessing
                                    ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed shadow-none'
                                    : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-500/20 active:scale-[0.98]'
                                }`}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Submitting...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Submit Deliverable</span>
                                        <Send size={15} />
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
