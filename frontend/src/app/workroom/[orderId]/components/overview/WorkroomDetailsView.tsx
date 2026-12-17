"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FileText, ShieldCheck, CreditCard, Scale,
  CheckCircle2, Clock, ExternalLink, Calendar,
  Receipt, User, Layers, Info, Download, AlertTriangle, Briefcase
} from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";
import { OrderDetails } from "../../types";

interface WorkroomDetailsViewProps {
  tab: "project" | "contract" | "payments" | "policies";
  order: OrderDetails | any;
  onViewReceipt?: () => void;
}

export default function WorkroomDetailsView({
  tab,
  order,
  onViewReceipt
}: WorkroomDetailsViewProps) {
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
    <div className="p-5 sm:p-7 max-w-4xl mx-auto w-full space-y-6 text-slate-800 dark:text-zinc-200 font-plus-jakarta">
      
      {/* ── TAB 1: PROJECT BRIEF & SCOPE (DOCUMENT FORMAT) ── */}
      {tab === "project" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-6 shadow-2xs"
        >
          {/* Top Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold uppercase tracking-wide border border-indigo-100 dark:border-indigo-900/50">
                {order.packageType ? `${order.packageType.toUpperCase()} PACKAGE` : "CUSTOM TIER"}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-xs font-bold">
                Revisions: {order.revisionsAllowed ? `${order.revisionsAllowed} Included` : "Unlimited"}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-xs font-bold flex items-center gap-1">
                <Clock size={12} className="text-slate-400" />
                Due: {order.deadline ? format(new Date(order.deadline), "MMM dd, yyyy") : "Open Timeline"}
              </span>
              {order.requirementsSubmitted && (
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 border border-emerald-100 dark:border-emerald-900/40">
                  <CheckCircle2 size={12} />
                  Requirements Submitted
                </span>
              )}
            </div>
            <span className="text-xs font-mono font-bold text-slate-400 dark:text-zinc-500">
              ID: #{(order._id || order.orderId || '').slice(-8)}
            </span>
          </div>

          {/* Document Header: Title */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Project Specification & Scope
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
              {order.projectTitle || "Freelance Project Deliverable"}
            </h2>
          </div>

          {/* Document Section: Requirements & Client Brief */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
              <FileText size={13} className="text-slate-400" />
              Requirements & Scope Description
            </h4>
            <div className="text-sm font-normal text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {order.requirementsText || order.projectDescription || "No detailed requirements text recorded for this project order."}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── TAB 2: CONTRACT & LEGAL TERMS (DOCUMENT FORMAT) ── */}
      {tab === "contract" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-6 shadow-2xs"
        >
          {/* Top Header & Identifier */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold uppercase tracking-wide border border-indigo-100 dark:border-indigo-900/50">
                Service Agreement
              </span>
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-zinc-400">
                {contractCode}
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500">
              Executed: {order.createdAt ? format(new Date(order.createdAt), "MMMM dd, yyyy") : "August 2026"}
            </span>
          </div>

          {/* Parties Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Buyer (Client)</span>
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">{order.clientName || "Client"}</p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Seller (Contractor)</span>
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">{order.freelancerName || "Freelancer"}</p>
            </div>
          </div>

          {/* Standard Contract Clauses */}
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Legally Binding Agreement Terms
            </h4>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>Intellectual Property & Ownership Transfer</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed pl-5 font-normal">
                Upon client approval and final disbursement of milestone funds from escrow, all worldwide intellectual property rights, copyrights, and commercial title in the submitted deliverables transfer exclusively to the client.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>Confidentiality & Non-Disclosure (NDA)</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed pl-5 font-normal">
                Both parties agree to treat all project specifications, source codes, design files, and workroom communications as confidential and proprietary business information.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── TAB 3: PAYMENTS & ESCROW BREAKDOWN ── */}
      {tab === "payments" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-6 shadow-2xs"
        >
          {/* Top Header & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-md text-xs font-extrabold uppercase tracking-wide border ${
                isCompleted 
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-900/50"
                  : isEscrowFunded 
                  ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-900/50"
                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50"
              }`}>
                {isCompleted ? "Payment Released" : isEscrowFunded ? "100% Funded in Escrow" : "Pending Escrow Deposit"}
              </span>
              <span className="text-xs font-mono font-bold text-slate-400 dark:text-zinc-500">
                Order #{order._id?.slice(-8) || order.orderId?.slice(-8)}
              </span>
            </div>

            {onViewReceipt && (
              <button
                onClick={onViewReceipt}
                className="h-8 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              >
                <Receipt size={13} />
                <span>View Tax Invoice</span>
              </button>
            )}
          </div>

          {/* Document Section: Amount Display */}
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Total Order Budget
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-zinc-50 font-mono tracking-tight">
                ₹{budgetNum.toLocaleString("en-IN")}
              </span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={13} />
                Escrow Protected
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              {isCompleted 
                ? "Milestone review accepted. All escrow funds have been disbursed to the contractor."
                : isEscrowFunded 
                ? "100% of project funds are held securely in FreelanceHub Escrow. Funds are only released after client review and approval."
                : "Escrow payment is required before the contractor begins official delivery work."}
            </p>
          </div>

          {/* Document Section: Financial Breakdown Table */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Financial Breakdown
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
              <div className="py-2.5 flex items-center justify-between text-slate-600 dark:text-zinc-400">
                <span className="font-medium">Agreed Milestone Amount</span>
                <span className="font-bold font-mono text-slate-900 dark:text-zinc-100">₹{budgetNum.toLocaleString("en-IN")}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-slate-600 dark:text-zinc-400">
                <span className="font-medium">FreelanceHub Escrow Protection & Trust Fee</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Included (₹0)</span>
              </div>
              <div className="py-3 flex items-center justify-between text-slate-900 dark:text-zinc-50 font-black text-sm">
                <span>Total Secured in Escrow</span>
                <span className="font-mono text-base font-black">₹{budgetNum.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Trust Banner Footer */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-zinc-850/50 border border-slate-200/70 dark:border-zinc-800 flex items-center gap-3">
            <ShieldCheck size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <p className="text-[11.5px] font-medium text-slate-600 dark:text-zinc-400 leading-snug">
              FreelanceHub Escrow guarantees funds are securely held and only released when both parties confirm satisfactory milestone delivery.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── TAB 4: POLICIES & ESCROW GUIDELINES (DOCUMENT FORMAT) ── */}
      {tab === "policies" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-6 shadow-2xs"
        >
          <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-zinc-800">
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Workroom Guidelines & Protections
            </span>
            <Link
              href="/escrow-agreement"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Full Agreement</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                <span>Milestone Escrow Guarantee</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed font-normal pl-6">
                Clients never risk paying for incomplete work, and freelancers are guaranteed payment when deliverables match agreed specifications.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <Clock size={15} className="text-indigo-600 shrink-0" />
                <span>3-Day Review & Auto-Acceptance Rule</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed font-normal pl-6">
                Once a final deliverable is submitted, the client has 72 hours (3 days) to review or request revisions. If no action is taken, the milestone auto-completes to protect contractor timelines.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                <span>Dispute Mediation Support</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed font-normal pl-6">
                If a disagreement occurs regarding project scope, either party can raise a dispute to freeze escrow funds and involve FreelanceHub resolution staff.
              </p>
            </div>
          </div>
        </motion.div>
      )}

    </div>
  );
}
