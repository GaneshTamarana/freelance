import React from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { ClientPrefs } from "@/types/settings";

interface ClientTabProps {
    state: {
        clientPrefs: ClientPrefs;
        setClientPrefs: (prefs: ClientPrefs) => void;
        router: any;
        triggerChange: () => void;
    };
}

export function ClientTab({ state }: ClientTabProps) {
    const {
        clientPrefs,
        setClientPrefs,
        router,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                        Client Settings
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Manage your company and billing information.
                    </p>
                </div>
                <button 
                    onClick={() => router.push("/client/dashboard")}
                    className="w-full sm:w-auto px-4 h-9 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-indigo-600 rounded-[9px] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                    Open Client Dashboard <ArrowUpRight size={14} className="text-indigo-600" />
                </button>
            </div>

            <div className="space-y-6">
                {/* Company Information Section */}
                <div className="space-y-4">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                            Company Information
                        </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Company Name</label>
                            <input 
                                type="text" 
                                placeholder="e.g. ABC Technologies"
                                value={clientPrefs.companyName}
                                onChange={(e) => { setClientPrefs({...clientPrefs, companyName: e.target.value}); triggerChange(); }}
                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Industry / Domain</label>
                            <input 
                                type="text" 
                                placeholder="e.g. Software & Technology"
                                value={clientPrefs.industry}
                                onChange={(e) => { setClientPrefs({...clientPrefs, industry: e.target.value}); triggerChange(); }}
                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Company Website</label>
                        <input 
                            type="text" 
                            placeholder="e.g. https://abc-tech.com"
                            value={clientPrefs.companyWebsite}
                            onChange={(e) => { setClientPrefs({...clientPrefs, companyWebsite: e.target.value}); triggerChange(); }}
                            className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">GST Number</label>
                            <input 
                                type="text" 
                                placeholder="e.g. 36AAAAA1111A1Z1"
                                value={clientPrefs.gstin}
                                onChange={(e) => { setClientPrefs({...clientPrefs, gstin: e.target.value}); triggerChange(); }}
                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">PAN Number</label>
                            <input 
                                type="text" 
                                placeholder="e.g. ABCDE1234F"
                                value={clientPrefs.pan}
                                onChange={(e) => { setClientPrefs({...clientPrefs, pan: e.target.value}); triggerChange(); }}
                                className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>

                <hr className="border-slate-100 dark:border-zinc-800 my-4" />

                {/* Billing Address Section */}
                <div className="space-y-1.5">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                            Billing Address
                        </h4>
                        <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mt-0.5">Official office address for invoices</span>
                    </div>
                    <input 
                        type="text" 
                        value={clientPrefs.billingAddress}
                        onChange={(e) => { setClientPrefs({...clientPrefs, billingAddress: e.target.value}); triggerChange(); }}
                        className="w-full h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none transition-all"
                    />
                </div>

                <hr className="border-slate-100 dark:border-zinc-800 my-4" />

                {/* Saved Payment Method Section */}
                <div className="space-y-3">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
                            Saved Payment Method
                        </h4>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-col">
                            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">Default card for checkout</label>
                        </div>
                        <select 
                            value={clientPrefs.savedPayment}
                            onChange={(e) => { setClientPrefs({...clientPrefs, savedPayment: e.target.value}); triggerChange(); }}
                            className="w-full sm:w-64 h-10 px-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-[9px] text-sm font-medium outline-none cursor-pointer"
                        >
                            <option value="Visa **** 4321">Visa **** 4321</option>
                            <option value="Mastercard **** 8888">Mastercard **** 8888</option>
                            <option value="Razorpay Wallet">Razorpay Wallet</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );
}
