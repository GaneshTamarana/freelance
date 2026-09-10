"use client";

import React from "react";
import { Clock, CheckCircle2, Info } from "lucide-react";

export default function AwaitingClientPaymentView() {
    return (
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 size={18} />
                </div>
                <div>
                    <h3 className="text-[12.5px] font-bold text-slate-800 tracking-tight leading-tight">Request Accepted!</h3>
                    <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Awaiting client payment</p>
                </div>
            </div>

            <div className="p-4 bg-emerald-50/20 rounded-xl border border-emerald-100/30">
                <p className="text-[11.5px] font-bold text-slate-800 leading-snug mb-1">Great! You've accepted this request.</p>
                <p className="text-[11px] font-medium text-slate-600 leading-relaxed">
                    Now the client has been notified to fund the project budget to the escrow. The work officially starts as soon as the funds are secured.
                </p>
            </div>

            <div className="flex items-start gap-2.5 p-3 bg-blue-50/20 rounded-xl border border-blue-100/30">
                <Clock size={14} className="text-blue-550 text-blue-500 shrink-0 mt-0.5" />
                <p className="text-[10px] font-medium text-slate-600 leading-relaxed">
                    The client has <span className="font-bold">24 hours</span> to fund the project. If they don't respond, the request will automatically expire to save your time.
                </p>
            </div>

            <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                <Info size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <p className="text-[10px] font-medium text-slate-500 leading-relaxed">
                    You can continue chatting with the client to prepare for the project and gather more resources while we wait for the payment.
                </p>
            </div>
        </div>
    );
}
