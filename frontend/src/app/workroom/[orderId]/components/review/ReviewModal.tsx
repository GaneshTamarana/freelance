"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Star, X, CheckCircle2, Send } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";

interface ReviewModalProps {
    orderId: string;
    isClient: boolean;
    counterpartName: string;
    counterpartAvatar: string;
    onClose: () => void;
    onSubmitted: () => void;
}

const REVIEW_LABELS = ["Terrible", "Bad", "Okay", "Good", "Excellent"];

export default function ReviewModal({
    orderId,
    isClient,
    counterpartName,
    counterpartAvatar,
    onClose,
    onSubmitted,
}: ReviewModalProps) {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const reviewType = isClient ? "client_to_freelancer" : "freelancer_to_client";
    const activeRating = hoverRating || rating;

    const handleSubmit = async () => {
        if (!rating || !comment.trim()) return;
        setSubmitting(true);
        try {
            await freelanceApi.submitReview({ orderId, rating, comment, reviewType });
            setSubmitted(true);
            setTimeout(onSubmitted, 1800);
        } catch (err) {
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-10 max-w-lg w-full shadow-2xl relative"
            >
                {/* Close */}
                {!submitted && (
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 rounded-lg sm:rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-250 transition-colors cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                )}

                {submitted ? (
                    /* ─── Success State ─── */
                    <div className="text-center py-6 sm:py-8">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                            <CheckCircle2 size={32} className="text-emerald-500" />
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black text-[#0A0A0A] mb-2">Review Submitted!</h3>
                        <p className="text-xs sm:text-sm text-gray-455 font-medium">
                            Thank you for your feedback. It helps the community grow.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Header */}
                        <div className="flex items-center gap-3 sm:gap-4 mb-5 sm:mb-8">
                            <img
                                src={counterpartAvatar && counterpartAvatar.trim() !== "" ? counterpartAvatar : `https://ui-avatars.com/api/?name=${encodeURIComponent(counterpartName)}&background=f3f4f6&color=4b5563&bold=true`}
                                alt={counterpartName}
                                className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl object-cover border border-gray-100 shadow-sm"
                            />
                            <div>
                                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5 sm:mb-1">
                                    {isClient ? "How was working with" : "Review your client"}
                                </p>
                                <h3 className="text-lg sm:text-xl font-black text-[#0A0A0A] tracking-tight">
                                    {counterpartName}
                                </h3>
                            </div>
                        </div>

                        {/* Star Rating */}
                        <div className="mb-5 sm:mb-8">
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 sm:mb-4">
                                Overall Rating
                            </p>
                            <div className="flex items-center gap-2 sm:gap-3">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        onClick={() => setRating(star)}
                                        onMouseEnter={() => setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        className="transition-transform hover:scale-110 cursor-pointer"
                                    >
                                        <Star
                                            size={28}
                                            className={`transition-colors ${star <= activeRating
                                                ? "text-amber-400 fill-amber-400"
                                                : "text-gray-200 fill-gray-200"
                                                }`}
                                        />
                                    </button>
                                ))}
                                {activeRating > 0 && (
                                    <span className="ml-2 sm:ml-3 text-[10px] sm:text-sm font-black text-[#0A0A0A] uppercase tracking-widest active-rating-label">
                                        {REVIEW_LABELS[activeRating - 1]}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Comment */}
                        <div className="mb-6 sm:mb-8">
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 sm:mb-3">
                                Your Review
                            </p>
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder={
                                    isClient
                                        ? "Describe the quality of work..."
                                        : "Describe the client's clarity..."
                                }
                                rows={4}
                                maxLength={1000}
                                className="w-full bg-gray-55 border border-black/5 p-4 sm:p-5 rounded-xl sm:rounded-2xl text-[13px] sm:text-sm font-medium text-gray-750 focus:outline-none focus:border-indigo-400/50 transition-all placeholder:text-gray-300 resize-none leading-relaxed"
                            />
                            <p className="text-right text-[10px] text-gray-300 mt-1">{comment.length}/1000</p>
                        </div>

                        {/* Submit */}
                        <div className="flex gap-2 sm:gap-3">
                            <button
                                onClick={onClose}
                                className="px-5 sm:px-6 h-12 sm:h-14 bg-gray-100 text-gray-500 rounded-xl sm:rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all cursor-pointer"
                            >
                                Later
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={!rating || !comment.trim() || submitting}
                                className="flex-1 h-12 sm:h-14 bg-[#0A0A0A] text-white rounded-xl sm:rounded-2xl text-[10px] sm:text-[11px] font-black uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {submitting ? (
                                    <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <Send size={14} />
                                )}
                                {submitting ? "Submitting..." : "Submit Review"}
                            </button>
                        </div>
                    </>
                )}
            </motion.div>
        </div>
    );
}
