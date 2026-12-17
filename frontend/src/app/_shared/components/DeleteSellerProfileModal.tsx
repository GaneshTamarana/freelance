"use client";

import React, { useState } from "react";
import { 
  AlertTriangle, 
  Trash2, 
  Loader2, 
  X, 
  CheckCircle2, 
  ShieldAlert, 
  Clock, 
  Coins, 
  FileCheck, 
  ArrowRight,
  Send
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { freelanceApi } from "@/lib/freelance-api";

interface DeleteSellerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const REASON_PRESETS = [
  "Taking a break from freelancing",
  "Switching exclusively to client / buyer role",
  "Moving to another business entity",
  "Dissatisfied with order volume",
  "Other"
];

export default function DeleteSellerProfileModal({
  isOpen,
  onClose,
}: DeleteSellerProfileModalProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [selectedReason, setSelectedReason] = useState(REASON_PRESETS[0]);
  const [customReason, setCustomReason] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{ message?: string; activeOrders?: number } | null>(null);

  if (!isOpen) return null;

  const handleResetAndClose = () => {
    setIsSubmitted(false);
    setSubmittedInfo(null);
    setAcknowledged(false);
    setCustomReason("");
    setSelectedReason(REASON_PRESETS[0]);
    onClose();
  };

  const handleRequestDeletion = async () => {
    if (!acknowledged) {
      toast.error("Please acknowledge the admin compliance and escrow audit terms.");
      return;
    }

    const fullReason = selectedReason === "Other" 
      ? (customReason.trim() || "Other reason specified by seller")
      : `${selectedReason}${customReason.trim() ? ` - Details: ${customReason.trim()}` : ""}`;

    try {
      setLoading(true);
      const res = await freelanceApi.requestSellerProfileDeletion(fullReason);

      setIsSubmitted(true);
      setSubmittedInfo(res);
      toast.success(res?.message || "Seller profile deletion request submitted to admin.");
    } catch (err: any) {
      console.error("Failed to submit seller profile deletion request:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to submit deletion request. Please try again or contact support.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
      <div
        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleResetAndClose}
          disabled={loading}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 cursor-pointer"
          title="Close modal"
        >
          <X size={18} />
        </button>

        {isSubmitted ? (
          /* Success / Submitted Confirmation State */
          <div className="space-y-6 pt-2 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50 shadow-inner mx-auto">
              <CheckCircle2 size={32} />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Request Escalated to Admin
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                {submittedInfo?.message || "Your seller profile deletion request has been submitted to the Admin & Monitor team for escrow and balance verification."}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-950/70 rounded-2xl p-4 border border-slate-200 dark:border-zinc-800 space-y-3 text-left">
              <div className="flex items-start gap-3">
                <Clock size={16} className="text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-zinc-100">Review in Progress</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    The platform monitor team is inspecting pending escrow releases, active milestones, and balance settlements.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldAlert size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-zinc-100">Account Safety Guaranteed</p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Your Client profile and primary FreelanceHub credentials remain fully accessible and operational.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Request & Escalation Caution Form */
          <>
            {/* Warning Icon & Header */}
            <div className="flex items-start gap-4 pt-1">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-900/50 shadow-inner shrink-0 mt-0.5">
                <ShieldAlert size={24} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    Admin Escalation Required
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Request Seller Profile Deletion
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  Requires administrative compliance audit for pending escrows and balances.
                </p>
              </div>
            </div>

            {/* Caution & Audit Notice Card */}
            <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 text-xs font-bold">
                <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                <span>Why is this escalated to Admin & Monitor?</span>
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/90 font-medium leading-relaxed">
                To protect client funds and seller payouts, profile decommissioning cannot be completed instantly. The Admin & Monitor team will perform the following mandatory checks:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="flex items-start gap-2 bg-white/70 dark:bg-zinc-900/70 p-2.5 rounded-xl border border-amber-200/50 dark:border-amber-900/30 text-[11px] font-semibold text-slate-800 dark:text-zinc-200">
                  <FileCheck size={14} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>Pending Escrow & Active Deliverable Verification</span>
                </div>
                <div className="flex items-start gap-2 bg-white/70 dark:bg-zinc-900/70 p-2.5 rounded-xl border border-amber-200/50 dark:border-amber-900/30 text-[11px] font-semibold text-slate-800 dark:text-zinc-200">
                  <Coins size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Wallet Balance & Unsettled Payout Clearance</span>
                </div>
              </div>
            </div>

            {/* What stays vs what is removed */}
            <div className="bg-slate-50 dark:bg-zinc-950/60 rounded-2xl p-3.5 border border-slate-100 dark:border-zinc-800 space-y-2 text-xs font-semibold">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>Main FreelanceHub account & login remain 100% active</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={14} className="shrink-0" />
                <span>Client profile, course history & hiring access remain safe</span>
              </div>
              <div className="flex items-center gap-2 text-rose-500 dark:text-rose-400">
                <Trash2 size={14} className="shrink-0" />
                <span>Seller workspace, published gigs & proposals will be deleted upon admin approval</span>
              </div>
            </div>

            {/* Reason selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Reason for requesting deletion (Escalation Context)
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full h-10 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {REASON_PRESETS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>

              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Additional notes for admin review (optional)..."
                rows={2}
                maxLength={400}
                className="w-full p-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 resize-none"
              />
            </div>

            {/* Acknowledgment Checkbox */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 rounded text-amber-600 focus:ring-amber-500/30 accent-amber-600 shrink-0 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                I understand this request will be escalated to the Admin & Monitor team to verify pending escrows, ongoing orders, and balance clearance before final account deletion.
              </span>
            </label>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleResetAndClose}
                disabled={loading}
                className="w-full sm:w-1/2 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRequestDeletion}
                disabled={loading || !acknowledged}
                className="w-full sm:w-1/2 py-3 px-4 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 dark:disabled:bg-zinc-800 disabled:text-slate-400 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed active:scale-95"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Escalating Request...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>Submit Deletion Request</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
