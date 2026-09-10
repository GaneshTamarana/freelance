"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, ListChecks, ArrowRight } from "lucide-react";
import { useWorkroomStore } from "../../store/workroomStore";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export default function SubmitRequirementsModal({ isOpen, onClose, onSuccess }: Props) {
    const { order } = useWorkroomStore();
    const [requirements, setRequirements] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSubmit = async () => {
        if (!requirements.trim() || !order?._id || isProcessing) return;
        
        setIsProcessing(true);
        try {
            // BACKEND DTO Expects { requirementsText: string }
            await freelanceApi.submitRequirements(order._id, {
                requirementsText: requirements.trim()
            });
            toast.success("Requirements submitted! The freelancer can now begin work.");
            onSuccess?.();
            onClose();
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to submit requirements");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 text-left" role="dialog">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#0A1F44]/60 backdrop-blur-md"
                    />
                    
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
                    >
                        <div className="p-10">
                            <div className="flex items-center justify-between mb-10">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                        <ListChecks size={24} />
                                    </div>
                                    <div className="flex flex-col">
                                        <h2 className="text-2xl font-black text-[#0A1F44] tracking-tight">Submit Project Requirements</h2>
                                        <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest mt-1">Provide details to start the project</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={onClose}
                                    className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-all active:scale-95 cursor-pointer"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-8">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-black text-gray-300 uppercase tracking-widest">REQUIREMENTS BRIEF</label>
                                        <span className="text-[10px] font-bold text-indigo-600 px-2 py-0.5 bg-indigo-50 rounded italic">Required</span>
                                    </div>
                                    <textarea 
                                        placeholder="Describe the project goals, any specific branding, colors, or technical details the freelancer needs..."
                                        value={requirements}
                                        onChange={(e) => setRequirements(e.target.value)}
                                        className="w-full min-h-[250px] bg-gray-50 border border-gray-100 rounded-3xl p-8 text-sm font-medium text-[#0A1F44] outline-none focus:border-indigo-200 transition-all placeholder:text-gray-300 resize-none leading-relaxed"
                                    />
                                </div>

                                <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100 flex items-start gap-4">
                                    <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-amber-600 shrink-0">
                                        <ArrowRight size={16} />
                                    </div>
                                    <p className="text-[11px] font-bold text-amber-700 leading-relaxed uppercase tracking-tight">
                                        Submitting requirements will officially start the project clock. Be clear to avoid delays.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 mt-12">
                                <button 
                                    onClick={onClose}
                                    className="flex-1 h-16 bg-white border border-gray-100 text-[#0A1F44] rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] hover:bg-gray-55 transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleSubmit}
                                    disabled={!requirements.trim() || isProcessing}
                                    className={`flex-[2] h-16 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-2 group cursor-pointer ${
                                        !requirements.trim() || isProcessing
                                        ? 'bg-gray-100 text-gray-300 cursor-not-allowed shadow-none'
                                        : 'bg-[#0A1F44] text-white shadow-[#0A1F44]/20 hover:scale-[1.02] active:scale-95'
                                    }`}
                                >
                                    {isProcessing ? (
                                        <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            Start Project
                                            <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
