import React, { useState } from "react";
import { ArrowUpRight, HelpCircle, AlertTriangle } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import { FreelancerPrefs } from "@/types/settings";
import DeleteSellerProfileModal from "@/app/_shared/components/DeleteSellerProfileModal";

interface FreelancerTabProps {
    state: {
        freelancerPrefs: FreelancerPrefs;
        setFreelancerPrefs: (prefs: FreelancerPrefs) => void;
        router: any;
        triggerChange: () => void;
    };
}

export function FreelancerTab({ state }: FreelancerTabProps) {
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const {
        freelancerPrefs,
        setFreelancerPrefs,
        router,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                        Freelancer Settings
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Manage your freelance preferences and work settings.
                    </p>
                </div>
                <button 
                    onClick={() => router.push("/seller/gigs")}
                    className="w-full sm:w-auto px-4 h-9 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-indigo-600 rounded-[9px] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                    Open Seller Dashboard <ArrowUpRight size={14} className="text-indigo-600" />
                </button>
            </div>

            <div className="space-y-6">
                {/* General Section */}
                <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">General</h4>
                    
                    <div className="space-y-3">
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                            <div>
                                <h5 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Availability</h5>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Accept incoming work requests</p>
                            </div>
                            <ToggleSwitch 
                                checked={freelancerPrefs.availability}
                                onChange={(checked) => { setFreelancerPrefs({...freelancerPrefs, availability: checked}); triggerChange(); }}
                            />
                        </div>
                    </div>
                </div>

                {/* Automation Section */}
                <div className="space-y-3 pt-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Automation</h4>
                    
                    <div className="space-y-3">
                        <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] space-y-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h5 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Auto Reply</h5>
                                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Automatically reply to first incoming messages</p>
                                </div>
                                <ToggleSwitch 
                                    checked={freelancerPrefs.autoReply}
                                    onChange={(checked) => { setFreelancerPrefs({...freelancerPrefs, autoReply: checked}); triggerChange(); }}
                                />
                            </div>

                            {freelancerPrefs.autoReply && (
                                <div className="pt-3 border-t border-slate-200/70 dark:border-zinc-800/80 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                                            Custom Auto Reply Message
                                        </label>
                                        <span className="text-[11px] font-medium text-slate-400">
                                            {(freelancerPrefs.autoReplyMessage || "").length}/500
                                        </span>
                                    </div>
                                    <textarea
                                        rows={3}
                                        maxLength={500}
                                        placeholder="e.g. Thanks for reaching out! I've received your message and will respond within a few hours."
                                        value={freelancerPrefs.autoReplyMessage || ""}
                                        onChange={(e) => {
                                            setFreelancerPrefs({ ...freelancerPrefs, autoReplyMessage: e.target.value });
                                            triggerChange();
                                        }}
                                        className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] p-3 text-xs font-medium text-slate-900 dark:text-zinc-100 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-all resize-none leading-relaxed placeholder:text-slate-400"
                                    />
                                    <p className="text-[11px] text-slate-400 font-medium">
                                        Sent automatically to clients when they send their first message to you.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                            <div>
                                <h5 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Vacation Mode</h5>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Temporarily hide your profile and gigs</p>
                            </div>
                            <ToggleSwitch 
                                checked={freelancerPrefs.vacationMode}
                                onChange={(checked) => { setFreelancerPrefs({...freelancerPrefs, vacationMode: checked}); triggerChange(); }}
                            />
                        </div>
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                    <h4 className="text-sm font-bold text-rose-600 tracking-tight flex items-center gap-1.5">
                        <AlertTriangle size={15} /> Danger Zone
                    </h4>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 rounded-[9px] gap-3">
                        <div>
                            <h5 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Request Seller Profile Deletion</h5>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                                Escalates to Admin & Monitor compliance to verify pending escrows and wallet balances before final seller profile decommissioning.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsDeleteModalOpen(true)}
                            className="h-10 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-[9px] transition-all shadow-2xs active:scale-95 cursor-pointer shrink-0"
                        >
                            Request Deletion
                        </button>
                    </div>
                </div>

                <DeleteSellerProfileModal 
                    isOpen={isDeleteModalOpen} 
                    onClose={() => setIsDeleteModalOpen(false)} 
                />
            </div>
        </div>
    );
}
