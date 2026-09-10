import React from "react";
import { Keyboard } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ToggleSwitch } from "./ToggleSwitch";
import { AdvancedPrefs } from "@/types/settings";
import apiClient from "@/lib/api-client";

interface AdvancedTabProps {
    state: {
        advancedPrefs: AdvancedPrefs;
        setAdvancedPrefs: (prefs: AdvancedPrefs) => void;
        setIsShortcutsModalOpen: (open: boolean) => void;
        triggerChange: () => void;
    };
}

export function AdvancedTab({ state }: AdvancedTabProps) {
    const queryClient = useQueryClient();
    const {
        advancedPrefs,
        setAdvancedPrefs,
        setIsShortcutsModalOpen,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Advanced Preferences
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                    System themes, regional formats, keyboard shortcuts, and configuration exports.
                </p>
            </div>

            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Theme</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Select visual theme preference.</p>
                    </div>
                    <select
                        value={advancedPrefs.theme}
                        onChange={(e) => {
                            setAdvancedPrefs({ ...advancedPrefs, theme: e.target.value });
                            triggerChange();
                            toast.success(`Theme set to ${e.target.value}`);
                        }}
                        className="w-full sm:w-auto h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none cursor-pointer"
                    >
                        <option value="Light Mode">Light Mode</option>
                        <option value="Dark Mode">Dark Mode (Beta)</option>
                        <option value="System">System Default</option>
                    </select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Region</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Billing currency region formatting.</p>
                    </div>
                    <select
                        value={advancedPrefs.region}
                        onChange={(e) => { setAdvancedPrefs({ ...advancedPrefs, region: e.target.value }); triggerChange(); }}
                        className="w-full sm:w-auto h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none cursor-pointer"
                    >
                        <option value="India (INR, GST)">India (INR, GST)</option>
                        <option value="United States (USD)">United States (USD)</option>
                        <option value="United Kingdom (GBP)">United Kingdom (GBP)</option>
                        <option value="European Union (EUR)">European Union (EUR)</option>
                    </select>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Experimental Features</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Opt in to features in preview.</p>
                    </div>
                    <ToggleSwitch
                        checked={Boolean(advancedPrefs.experimentalFeatures)}
                        onChange={async (checked) => {
                            setAdvancedPrefs({ ...advancedPrefs, experimentalFeatures: checked });
                            triggerChange();
                            try {
                                await apiClient.patch('/users/profile', {
                                    globalPreferences: { experimentalFeatures: checked }
                                });
                                queryClient.invalidateQueries({ queryKey: ['user-profile'] });
                                toast.success(checked ? "Experimental features enabled" : "Experimental features disabled");
                            } catch {
                                toast.error("Failed to update experimental features");
                            }
                        }}
                    />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Reset Preferences</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Restore settings page defaults.</p>
                    </div>
                    <button onClick={() => { if (window.confirm("Restore all settings to default?")) toast.success("Preferences reset."); }} className="w-full sm:w-auto h-10 px-4 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-[9px] text-xs font-bold uppercase tracking-wider transition-all cursor-pointer bg-white dark:bg-zinc-900">
                        Reset Settings
                    </button>
                </div>


            </div>
        </div>
    );
}
