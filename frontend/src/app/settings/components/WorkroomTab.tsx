import React from "react";
import { ArrowUpRight } from "lucide-react";
import { WorkroomPrefs } from "@/types/settings";
import { SettingsMode } from "@/config/settingsTabs";

interface WorkroomTabProps {
    state: {
        workroomPrefs: WorkroomPrefs;
        setWorkroomPrefs: (prefs: WorkroomPrefs) => void;
        handleOpenActiveWorkroom: () => void;
        triggerChange: () => void;
        mode: SettingsMode;
    };
}

export function WorkroomTab({ state }: WorkroomTabProps) {
    const {
        workroomPrefs,
        setWorkroomPrefs,
        handleOpenActiveWorkroom,
        triggerChange,
        mode
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                        Workroom Settings
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Configure active contract automation, confirmations, and templates.
                    </p>
                </div>
                <button 
                    onClick={handleOpenActiveWorkroom}
                    className="w-full sm:w-auto px-4 h-9 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-indigo-600 rounded-[9px] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                    Open Active Workroom <ArrowUpRight size={14} className="text-indigo-600" />
                </button>
            </div>

            <div className="space-y-4">
                {/* Auto Approve Inactive Deliveries */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] gap-4">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Auto-Approve Inactive Deliveries</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Automatically releases escrow payment to seller if client does not review delivery within specified days.</p>
                    </div>
                    <select 
                        value={workroomPrefs.autoAcceptDays}
                        onChange={(e) => { setWorkroomPrefs({...workroomPrefs, autoAcceptDays: e.target.value}); triggerChange(); }}
                        className="h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none cursor-pointer"
                    >
                        <option value="3">3 Days (Recommended)</option>
                        <option value="5">5 Days</option>
                        <option value="7">7 Days</option>
                    </select>
                </div>

                {/* Reminder Times */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] gap-4">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Reminder Times</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Send alert reminders to client before delivery auto-release.</p>
                    </div>
                    <div className="flex items-center gap-4 w-full sm:w-64">
                        <input 
                            type="range" 
                            min="1" 
                            max="24" 
                            value={workroomPrefs.reminderHours}
                            onChange={(e) => { setWorkroomPrefs({...workroomPrefs, reminderHours: parseInt(e.target.value)}); triggerChange(); }}
                            className="w-full h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-600 outline-none"
                        />
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 w-12 text-center shrink-0 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 py-1 rounded-[7px] shadow-2xs">
                            {workroomPrefs.reminderHours}h
                        </span>
                    </div>
                </div>

            </div>
        </div>
    );
}
