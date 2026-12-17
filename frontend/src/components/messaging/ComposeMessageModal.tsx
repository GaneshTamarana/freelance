"use client";

import React, { useState } from "react";
import { X, Send, Loader2, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import { isContactInfoBlocked } from "@/utils/messageModeration";

import { usePathname } from "next/navigation";

interface ComposeMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
    recipientId: string;
    recipientName: string;
    recipientRole?: string;
    recipientAvatar?: string;
    senderRole?: 'client' | 'seller';
}

export default function ComposeMessageModal({
    isOpen,
    onClose,
    recipientId,
    recipientName,
    senderRole,
}: ComposeMessageModalProps) {
    const pathname = usePathname();
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const isSubjectBlocked = isContactInfoBlocked(subject);
    const isMessageBlocked = isContactInfoBlocked(message);
    const isBlocked = isSubjectBlocked || isMessageBlocked;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!message.trim()) {
            toast.error("Please enter a message");
            return;
        }

        // Comprehensive check for contact details/leakage keywords
        if (isBlocked) {
            toast.error("For your security, sharing contact details (emails, phone numbers, WhatsApp, Telegram, or off-platform links) is not allowed before a contract begins.");
            return;
        }

        setIsLoading(true);

        try {
            // 1. Create or fetch the conversation of type general_chat
            const detectedRole = senderRole || (pathname?.startsWith("/seller") ? "seller" : "client");
            const res = await apiClient.post("/conversations", {
                type: "general_chat",
                participantIds: [recipientId],
                subject: subject.trim() || undefined,
                role: detectedRole,
            });

            const conv = res.data?.data || res.data;
            const conversationId = conv?._id || conv?.id;

            if (!conversationId) {
                throw new Error("Failed to initialize conversation");
            }

            // 2. Send the first message
            await apiClient.post("/messages", {
                conversationId: conversationId,
                content: message.trim(),
                type: "text",
            });

            toast.success(`Message sent to ${recipientName}!`);
            setSubject("");
            setMessage("");
            onClose();
        } catch (error: any) {
            console.error("Failed to send initial message:", error);
            toast.error(error.response?.data?.message || "Failed to send message. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
                    >
                        {/* Modal Container */}
                        <motion.div
                            initial={{ scale: 0.95, y: 15, opacity: 0 }}
                            animate={{ scale: 1, y: 0, opacity: 1 }}
                            exit={{ scale: 0.95, y: 15, opacity: 0 }}
                            transition={{ type: "spring", duration: 0.35 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white dark:bg-zinc-900 rounded-3xl w-full max-w-lg border border-slate-100 dark:border-zinc-800 shadow-2xl flex flex-col font-plus-jakarta max-h-[90vh] overflow-y-auto my-auto"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-zinc-800/80 sticky top-0 bg-white dark:bg-zinc-900 z-10">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-800 dark:text-zinc-100 tracking-tight">
                                        Send Message
                                    </h3>
                                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                                        To {recipientName}
                                    </p>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700/80 text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 flex items-center justify-center transition-all cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Form */}
                            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
                                {/* Subject (Optional) */}
                                <div className="space-y-1.5">
                                    <label htmlFor="subject" className="text-[10px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest block">
                                        Subject <span className="text-[9px] text-slate-300 dark:text-zinc-600 font-bold">(Optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="subject"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        placeholder="What is this about?"
                                        disabled={isLoading}
                                        className={`w-full h-10 px-4 rounded-xl border bg-transparent transition-all outline-none text-slate-800 dark:text-zinc-200 text-sm placeholder:text-slate-400/80 dark:placeholder:text-zinc-600 font-semibold ${
                                            isSubjectBlocked 
                                                ? "border-amber-500 bg-amber-50/30 dark:bg-amber-950/20 focus:ring-4 focus:ring-amber-500/20"
                                                : "border-slate-200 dark:border-zinc-800 focus:ring-4 focus:ring-indigo-50/50 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-650"
                                        }`}
                                    />
                                </div>

                                {/* Message (Required) */}
                                <div className="space-y-1.5">
                                    <label htmlFor="message" className="text-[10px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest block">
                                        Message <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        id="message"
                                        rows={4}
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Write your message details..."
                                        disabled={isLoading}
                                        required
                                        className={`w-full p-4 rounded-xl border bg-transparent transition-all outline-none text-slate-800 dark:text-zinc-200 text-sm placeholder:text-slate-400/80 dark:placeholder:text-zinc-600 font-medium resize-none leading-relaxed ${
                                            isMessageBlocked 
                                                ? "border-amber-500 bg-amber-50/30 dark:bg-amber-950/20 focus:ring-4 focus:ring-amber-500/20"
                                                : "border-slate-200 dark:border-zinc-800 focus:ring-4 focus:ring-indigo-50/50 dark:focus:ring-indigo-950/20 focus:border-indigo-500 dark:focus:border-indigo-650"
                                        }`}
                                    />
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-start gap-1 mt-1 leading-normal">
                                        💡 <span>To protect your payments, keep communication and contract milestones on FreelanceHub. Contact details can be shared after a project starts.</span>
                                    </p>
                                </div>

                                {/* Real-time Moderation Warning Banner */}
                                {isBlocked && (
                                    <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl flex items-start gap-2.5 text-amber-800 dark:text-amber-300 text-xs leading-relaxed animate-in fade-in duration-200">
                                        <AlertTriangle className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                        <div>
                                            <span className="font-bold block mb-0.5 text-amber-900 dark:text-amber-200">
                                                Off-Platform Contact Details Detected
                                            </span>
                                            Sharing phone numbers, email addresses, external links, or payment details before starting a contract is restricted to protect your account and payments.
                                        </div>
                                    </div>
                                )}

                                {/* Footer Action Buttons */}
                                <div className="flex items-center justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        disabled={isLoading}
                                        className="h-10 px-5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-850 text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isLoading || !message.trim() || isBlocked}
                                        className="h-10 px-6 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 size={13} className="animate-spin" />
                                                <span>Sending...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Send size={13} />
                                                <span>Send message</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
