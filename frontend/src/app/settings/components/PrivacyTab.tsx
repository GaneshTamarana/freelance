import React from "react";
import { ChevronRight, ShieldAlert, UserX, Activity } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import { PrivacyPrefs, BlockedUser } from "@/types/settings";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface PrivacyTabProps {
    state: {
        privacyPrefs: PrivacyPrefs;
        setPrivacyPrefs: (prefs: PrivacyPrefs) => void;
        blockedList: BlockedUser[];
        setIsBlockedUsersModalOpen: (open: boolean) => void;
        triggerChange: () => void;
    };
}

export function PrivacyTab({ state }: PrivacyTabProps) {
    const queryClient = useQueryClient();
    const {
        privacyPrefs,
        setPrivacyPrefs,
        blockedList,
        setIsBlockedUsersModalOpen,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Privacy & Safety
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                    Manage your active online presence and restricted accounts across the platform.
                </p>
            </div>
            
            <div className="space-y-4">
                {/* Online Status Toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0">
                            <Activity size={18} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Show Online Status</h4>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                                Allow other clients and collaborators to see when you are active on the platform.
                            </p>
                        </div>
                    </div>
                    <ToggleSwitch 
                        checked={privacyPrefs.showOnline !== false}
                        onChange={async (checked) => { 
                            setPrivacyPrefs({ ...privacyPrefs, showOnline: checked }); 
                            triggerChange();
                            try {
                                await Promise.all([
                                    apiClient.patch('/freelance/clients/me/profile', {
                                        showOnline: checked,
                                        privacySettings: { showOnline: checked }
                                    }).catch(() => null),
                                    apiClient.patch('/users/profile', {
                                        privacySettings: { showOnline: checked }
                                    }).catch(() => null)
                                ]);
                                queryClient.invalidateQueries({ queryKey: ['user-profile'] });
                                queryClient.invalidateQueries({ queryKey: ['client-profile'] });
                                queryClient.invalidateQueries({ queryKey: ['seller-profile'] });
                                toast.success(checked ? "Online status is now visible" : "Online status is now hidden");
                            } catch {
                                toast.error("Failed to update online status");
                            }
                        }}
                    />
                </div>

                {/* Blocked Users Section Trigger Card */}
                <div 
                    onClick={() => setIsBlockedUsersModalOpen(true)}
                    className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 hover:border-indigo-200 dark:hover:border-indigo-800 rounded-[9px] cursor-pointer transition-all shadow-2xs group"
                >
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 mt-0.5 shrink-0">
                            <UserX size={18} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                Blocked Users
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                                Manage restricted accounts. Blocked users cannot message you or view direct proposals.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200/70 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                            {blockedList.length} {blockedList.length === 1 ? 'account' : 'accounts'}
                        </span>
                        <ChevronRight 
                            size={16} 
                            className="text-slate-400 group-hover:text-indigo-600 transition-colors" 
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

