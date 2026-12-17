"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, FileText, ShieldCheck, CreditCard, Scale,
  CheckCircle2, Clock, ExternalLink, Calendar,
  Receipt, User, Layers, Info, Download, AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";
import { OrderDetails } from "../../types";

interface ProjectDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderDetails | any;
  onViewReceipt?: () => void;
}

type TabType = "project" | "contract" | "payments" | "policies";

export default function ProjectDetailsDrawer({
  isOpen,
  onClose,
  order,
  onViewReceipt
}: ProjectDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>("project");

  if (!order) return null;

  const budgetNum = typeof order.budget === 'number' 
    ? order.budget 
    : Number(String(order.budget || '').replace(/[^0-9.]/g, '')) || 0;
  const isEscrowFunded = order.status !== "awaiting_payment" && order.status !== "pending_seller_acceptance" && order.status !== "declined" && order.status !== "cancelled";
  const isCompleted = order.status === "completed";

  const contractCode = order.contractId?._id 
    ? `CTR-${order.contractId._id.slice(-6).toUpperCase()}` 
    : `CTR-${(order._id || order.orderId || "2026").slice(-6).toUpperCase()}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Slide-over Sheet */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="relative w-full max-w-lg bg-white dark:bg-zinc-900 h-full shadow-2xl z-10 flex flex-col border-l border-slate-200 dark:border-zinc-800 font-plus-jakarta"
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-zinc-800 flex items-start justify-between gap-4 bg-slate-50/50 dark:bg-zinc-900/50 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-0.5 rounded-full border border-indigo-100 dark:border-indigo-900/50">
                    Order Reference
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400">
                    #{order._id || order.orderId}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100 tracking-tight truncate">
                  Project & Contract Details
                </h2>
              </div>

              <button
                onClick={onClose}
                aria-label="Close drawer"
                className="w-8 h-8 rounded-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
              >
                <X size={16} />
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0">
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100/80 dark:bg-zinc-800/80 rounded-xl">
                {[
                  { id: "project", label: "Project", icon: FileText },
                  { id: "contract", label: "Contract", icon: Scale },
                  { id: "payments", label: "Payments", icon: CreditCard },
                  { id: "policies", label: "Policies", icon: ShieldCheck },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as TabType)}
                      className={`h-8.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        isActive
                          ? "bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                          : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      <Icon size={13} className={isActive ? "text-indigo-600 dark:text-indigo-400" : "opacity-70"} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 custom-scrollbar text-slate-800 dark:text-zinc-200">
              {/* TAB 1: PROJECT BRIEF & SCOPE */}
              {activeTab === "project" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5"
                >
                  {/* Title & Overview Card */}
                  <div className="bg-slate-50/70 dark:bg-zinc-800/50 p-4 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                      Project Title
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                      {order.projectTitle || "Freelance Order Deliverable"}
                    </h3>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10.5px] font-extrabold uppercase tracking-wide border border-indigo-100 dark:border-indigo-900/50">
                        {order.packageType ? `${order.packageType.toUpperCase()} PACKAGE` : "CUSTOM TIER"}
                      </span>
                      {order.serviceType && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-200/60 dark:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-[10.5px] font-bold capitalize">
                          {order.serviceType}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Requirements / Brief Box */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText size={14} className="text-indigo-600" />
                        Project Requirements & Scope
                      </h4>
                      {order.requirementsSubmitted && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={12} />
                          Submitted
                        </span>
                      )}
                    </div>
                    <div className="p-4 bg-white dark:bg-zinc-850 rounded-2xl border border-slate-200/80 dark:border-zinc-750 text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                      {order.requirementsText || order.projectDescription || "No detailed requirements text recorded for this project order."}
                    </div>
                  </div>

                  {/* Revisions & Delivery Specs */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider block">
                        Revisions Allowed
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                        {order.revisionsAllowed ? `${order.revisionsAllowed} Revisions` : "Unlimited Revisions"}
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider block">
                        Target Delivery
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                        {order.deadline ? format(new Date(order.deadline), "MMM dd, yyyy") : "Open Timeline"}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 2: CONTRACT & LEGAL TERMS */}
              {activeTab === "contract" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="bg-slate-50/70 dark:bg-zinc-800/50 p-4 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-zinc-750 pb-2.5">
                      <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">Contract Reference</span>
                      <span className="font-mono text-xs font-black text-slate-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-md border border-slate-200/80 dark:border-zinc-700">
                        {contractCode}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500 dark:text-zinc-400">Buyer (Client)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100">{order.clientName || "Client"}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500 dark:text-zinc-400">Seller (Freelancer)</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100">{order.freelancerName || "Freelancer"}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500 dark:text-zinc-400">Execution Date</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100">
                        {order.createdAt ? format(new Date(order.createdAt), "MMM dd, yyyy") : "August 2026"}
                      </span>
                    </div>
                  </div>

                  {/* Core Legal Clauses */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
                      Standard Contract Clauses
                    </h4>

                    <div className="p-3.5 bg-white dark:bg-zinc-850 rounded-xl border border-slate-200/70 dark:border-zinc-750 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-zinc-100">
                        <CheckCircle2 size={14} className="text-indigo-600" />
                        <span>Intellectual Property Transfer</span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                        Upon client approval and final disbursement of milestone funds from escrow, all worldwide intellectual property rights in the submitted deliverables transfer exclusively to the client.
                      </p>
                    </div>

                    <div className="p-3.5 bg-white dark:bg-zinc-850 rounded-xl border border-slate-200/70 dark:border-zinc-750 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-zinc-100">
                        <CheckCircle2 size={14} className="text-indigo-600" />
                        <span>Confidentiality & Non-Disclosure</span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                        Both parties agree to treat all project specifications, proprietary codes, and workroom communications as confidential.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: PAYMENTS & ESCROW BREAKDOWN */}
              {activeTab === "payments" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Escrow Status Pill Card */}
                  <div className={`p-4 rounded-2xl border space-y-2.5 ${
                    isCompleted 
                      ? "bg-emerald-50/50 border-emerald-200/70 dark:bg-emerald-950/20 dark:border-emerald-900/50"
                      : isEscrowFunded 
                      ? "bg-indigo-50/40 border-indigo-200/70 dark:bg-indigo-950/20 dark:border-indigo-900/50"
                      : "bg-amber-50/50 border-amber-200/70 dark:bg-amber-950/20 dark:border-amber-900/50"
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Financial Status
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                        isCompleted 
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : isEscrowFunded 
                          ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                          : "bg-amber-100 text-amber-800 border-amber-200"
                      }`}>
                        {isCompleted ? "Payment Released" : isEscrowFunded ? "Funded in Escrow" : "Pending Payment"}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900 dark:text-zinc-50">
                        ₹{budgetNum.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">Total Contract Value</span>
                    </div>

                    <p className="text-[11.5px] text-slate-600 dark:text-zinc-400 font-medium leading-relaxed">
                      {isCompleted 
                        ? "Milestone review accepted. All escrow funds have been disbursed to the contractor."
                        : isEscrowFunded 
                        ? "100% of project funds are held securely in FreelanceHub Escrow. Funds are only released after client approval."
                        : "Escrow payment is required before the contractor begins official delivery work."}
                    </p>
                  </div>

                  {/* Payment Breakdown */}
                  <div className="bg-white dark:bg-zinc-850 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-750 space-y-2.5 text-xs">
                    <h4 className="font-bold text-slate-900 dark:text-zinc-100 pb-1 border-b border-slate-100 dark:border-zinc-700">
                      Breakdown Summary
                    </h4>
                    <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                      <span>Agreed Milestone Amount</span>
                      <span className="font-bold text-slate-900 dark:text-zinc-100">₹{budgetNum.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                      <span>Escrow Protection Fee</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">Included (₹0)</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-900 dark:text-zinc-100 font-black pt-2 border-t border-slate-100 dark:border-zinc-700 text-sm">
                      <span>Total Paid to Escrow</span>
                      <span>₹{budgetNum.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  {/* Receipt Action Button */}
                  {onViewReceipt && (
                    <button
                      onClick={onViewReceipt}
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
                    >
                      <Receipt size={15} />
                      <span>View Official Payment Receipt</span>
                    </button>
                  )}
                </motion.div>
              )}

              {/* TAB 4: POLICIES & ESCROW GUIDELINES */}
              {activeTab === "policies" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/60 dark:border-emerald-900/40 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                        <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                        <span>Milestone Escrow Guarantee</span>
                      </div>
                      <p className="text-[11.5px] text-emerald-800/90 dark:text-zinc-300 leading-relaxed font-medium">
                        Clients never risk paying for incomplete work, and freelancers are guaranteed payment when deliverables match agreed specifications.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                        <Clock size={15} className="text-indigo-600 shrink-0" />
                        <span>3-Day Review & Auto-Acceptance Rule</span>
                      </div>
                      <p className="text-[11.5px] text-slate-600 dark:text-zinc-400 leading-relaxed font-medium">
                        Once a final deliverable is submitted, the client has 72 hours (3 days) to review or request revisions. If no action is taken, the milestone auto-completes to protect contractor timelines.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50/70 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                        <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                        <span>Dispute Mediation Support</span>
                      </div>
                      <p className="text-[11.5px] text-slate-600 dark:text-zinc-400 leading-relaxed font-medium">
                        If a disagreement occurs regarding project scope, either party can raise a dispute to freeze escrow funds and involve FreelanceHub resolution staff.
                      </p>
                    </div>
                  </div>

                  {/* Read full policy link */}
                  <div className="pt-2">
                    <Link
                      href="/escrow-agreement"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-10 px-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center gap-2 hover:bg-indigo-100/60 transition-colors"
                    >
                      <span>Read Full Escrow Agreement Policy</span>
                      <ExternalLink size={13} />
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 text-center shrink-0">
              <span className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500">
                Guaranteed by FreelanceHub Escrow Protection
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
