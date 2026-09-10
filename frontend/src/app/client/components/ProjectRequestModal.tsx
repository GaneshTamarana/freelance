"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    X, 
    Briefcase, 
    FileText, 
    Calendar as CalendarIcon, 
    Send, 
    Package, 
    Loader2,
    CheckCircle2
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ProjectRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    gigId?: string;
    sellerName: string;
    gigTitle: string;
    packageName: string;
    price: string | number;
}

export default function ProjectRequestModal({
    isOpen,
    onClose,
    gigId,
    sellerName,
    gigTitle,
    packageName,
    price
}: ProjectRequestModalProps) {
    const [formData, setFormData] = useState({
        title: "",
        details: "",
        deadline: ""
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const dateInputRef = React.useRef<HTMLInputElement>(null);

    const handleSubmit = async () => {
        if (!formData.title || !formData.details || !formData.deadline) {
            toast.error("Please fill in all fields", {
                description: "All fields are required to send a project request."
            });
            return;
        }

        if (!gigId) {
            toast.error("Gig ID is missing. Please refresh and try again.");
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await freelanceApi.requestOrder({
                gigId,
                packageType: (packageName.toLowerCase() as any),
                projectTitle: formData.title,
                requirements: formData.details,
                clientDeadline: new Date(formData.deadline).toISOString(),
            });

            toast.success("Project request sent!", {
                description: `Sent to ${sellerName} for review.`
            });
            onClose();
            if ((response as any).orderId) {
                router.push(`/workroom/${(response as any).orderId}`);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to send request. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    const handleIconClick = () => {
        if (dateInputRef.current) {
            try {
                if ('showPicker' in HTMLInputElement.prototype) {
                    dateInputRef.current.showPicker();
                } else {
                    dateInputRef.current.focus();
                    dateInputRef.current.click();
                }
            } catch (e) {
                dateInputRef.current.focus();
            }
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
                {/* Backdrop with sophisticated blur */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/40 backdrop-blur-md"
                />

                {/* Adaptive Modal Card */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-[95vw] sm:w-full sm:max-w-xl md:max-w-2xl bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] overflow-hidden max-h-[90vh] sm:max-h-[95vh] flex flex-col border border-black/5"
                >
                    {/* Accent Top Line Indicator */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[#F4F4F0] z-20">
                        <div className="h-full w-full bg-[#5161F1]" />
                    </div>

                    {/* Interactive Top Close Button */}
                    <button 
                        onClick={onClose} 
                        className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-gray-400 hover:text-gray-900 border border-black/5 transition-all shadow-sm z-30"
                        title="Close request modal"
                    >
                        <X size={12} />
                    </button>

                    {/* Reconstructed Responsive Header */}
                    <div className="p-4 sm:p-5 pb-3 sm:pb-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10 shrink-0 pr-16 sm:pr-16">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-brand-primary rounded-full shadow-[2px_2px_4px_rgba(0,0,0,0.12)] flex items-center justify-center text-white shrink-0">
                                <Briefcase size={16} strokeWidth={2.5} />
                            </div>
                            <div className="space-y-0.5">
                                <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] leading-tight tracking-tight">New Project Request</h2>
                                <p className="text-[10px] sm:text-[11px] font-semibold text-zinc-400 leading-snug">
                                    Hiring <span className="text-zinc-700 font-bold">{sellerName}</span> for {gigTitle}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col text-left sm:text-right shrink-0 sm:pl-4">
                            <div className="text-[8px] sm:text-[9px] font-bold uppercase text-gray-400 tracking-wider mb-0.5 capitalize">{packageName} Package</div>
                            <div className="text-lg sm:text-xl font-bold text-brand-primary leading-none">
                                {typeof price === 'string' && price.startsWith('₹') ? price : `₹${price}`}
                            </div>
                        </div>
                    </div>

                    {/* Isolated Scrollable Form Container */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 sm:space-y-4 custom-scrollbar">
                        {/* Project Title Field */}
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <div className="w-5.5 h-5.5 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                                    <Package size={11} strokeWidth={2.5} />
                                </div>
                                <span className="text-xs font-semibold text-slate-900 leading-none">Project Title</span>
                            </div>
                            <span className="block text-[11px] text-slate-450 font-medium mt-0.5 mb-1.5 normal-case tracking-normal">Describe your project goals</span>
                            <input 
                                type="text"
                                placeholder="Name your project..."
                                className="w-full h-9.5 sm:h-10 bg-[#F8F9FD] border border-neutral-100 rounded-lg px-4 text-xs font-semibold focus:bg-white focus:border-brand-primary/30 focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all placeholder:text-zinc-400 border-gray-100"
                                value={formData.title}
                                onChange={(e) => setFormData({...formData, title: e.target.value})}
                            />
                        </div>

                        {/* Project Brief & Details Field */}
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <div className="w-5.5 h-5.5 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                                    <FileText size={11} strokeWidth={2.5} />
                                </div>
                                <span className="text-xs font-semibold text-slate-900 leading-none">Project Brief & Details</span>
                            </div>
                            <span className="block text-[11px] text-slate-450 font-medium mt-0.5 mb-1.5 normal-case tracking-normal">Mention references or design links if available</span>
                            <textarea 
                                rows={3}
                                placeholder="Describe what you need in detail. Mention colors, fonts, specs, or references......."
                                className="w-full bg-[#F8F9FD] border border-neutral-100 rounded-lg p-4 text-xs font-semibold focus:bg-white focus:border-brand-primary/30 focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all placeholder:text-zinc-400 resize-none leading-relaxed min-h-[90px] sm:min-h-[120px] border-gray-100"
                                value={formData.details}
                                onChange={(e) => setFormData({...formData, details: e.target.value})}
                            />
                        </div>

                        {/* Requested Deadline Field */}
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <div className="w-5.5 h-5.5 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                                    <CalendarIcon size={11} strokeWidth={2.5} />
                                </div>
                                <span className="text-xs font-semibold text-slate-900 leading-none">Requested Deadline</span>
                            </div>
                            <span className="block text-[11px] text-slate-450 font-medium mt-0.5 mb-1.5 normal-case tracking-normal">Expected delivery timeline</span>
                            <div className="relative group">
                                <style>{`
                                    input[type="date"]::-webkit-calendar-picker-indicator {
                                        background: transparent;
                                        bottom: 0;
                                        color: transparent;
                                        cursor: pointer;
                                        height: auto;
                                        left: 0;
                                        position: absolute;
                                        right: 0;
                                        top: 0;
                                        width: auto;
                                    }
                                `}</style>
                                <input 
                                    ref={dateInputRef}
                                    type="date"
                                    placeholder="dd-mm-yyyy"
                                    className="w-full h-9.5 sm:h-10 bg-[#F8F9FD] border border-neutral-100 rounded-lg px-4 text-xs font-semibold focus:bg-white focus:border-brand-primary/30 focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all placeholder:text-zinc-400 cursor-pointer border-gray-100"
                                    style={{ colorScheme: "light" }}
                                    value={formData.deadline}
                                    onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                                />
                                <div 
                                    onClick={handleIconClick}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-brand-primary transition-colors cursor-pointer z-10"
                                >
                                    <CalendarIcon size={14} />
                                </div>
                            </div>
                            <div className="flex items-start gap-2 px-1 pt-1.5">
                                <div className="w-3.5 h-3.5 rounded-full border border-zinc-300 flex items-center justify-center text-zinc-400 font-bold text-[8px] shrink-0 mt-0.5 font-mono">!</div>
                                <span className="text-[9px] text-zinc-400 font-medium normal-case tracking-normal leading-snug">Make sure to give this seller enough time to deliver quality work.</span>
                            </div>
                        </div>
                    </div>

                    {/* Responsive Actions Footer */}
                    <div className="p-4 sm:p-5 pt-3 sm:pt-4 border-t border-gray-100 bg-[#FCFCFD] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0 relative z-10">
                        <button 
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2.5 bg-white border border-neutral-200 rounded-lg text-xs font-bold text-zinc-500 hover:bg-gray-50 hover:text-[#0A0A0A] hover:border-black/10 transition-all flex items-center justify-center min-w-full sm:min-w-[130px] disabled:opacity-50"
                        >
                            Cancel Request
                        </button>
                        <button 
                            onClick={handleSubmit}
                            disabled={isSubmitting || !formData.title || !formData.details || !formData.deadline}
                            className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow transition-all min-w-full sm:min-w-[200px] group ${formData.title && formData.details && formData.deadline ? 'bg-brand-primary text-white shadow hover:bg-brand-primary-hover hover:scale-[1.01]' : 'bg-[#E5E5E5] text-[#999999] shadow-none cursor-default opacity-85'}`}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={12} className="animate-spin" />
                                    SENDING...
                                </>
                            ) : (
                                <>
                                    SEND PROJECT REQUEST
                                    <Send size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
