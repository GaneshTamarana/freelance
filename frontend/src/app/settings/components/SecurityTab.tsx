import React from "react";
import { Laptop, Phone, Globe, Lock } from "lucide-react";
import { SecurityPrefs } from "@/types/settings";

interface SecurityTabProps {
    state: {
        securityPrefs: SecurityPrefs;
        setSecurityPrefs: (prefs: SecurityPrefs) => void;
        setIsPasswordModalOpen: (open: boolean) => void;
        handleRevokeDevice: (deviceId: string) => void;
        triggerChange: () => void;
    };
}

export function SecurityTab({ state }: SecurityTabProps) {
    const {
        securityPrefs,
        setIsPasswordModalOpen,
        handleRevokeDevice,
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Security Settings
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                    Manage passwords and active session devices across your account.
                </p>
            </div>
            
            <div className="space-y-4">
                {/* Password Change */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-[7px] shrink-0 mt-0.5">
                            <Lock size={16} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Password</h4>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Update your account password to maintain security.</p>
                        </div>
                    </div>
                    <button 
                        type="button"
                        onClick={() => setIsPasswordModalOpen(true)}
                        className="w-full sm:w-auto h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[9px] text-xs font-bold uppercase tracking-wider transition-all shadow-2xs cursor-pointer border-none active:scale-95 shrink-0"
                    >
                        Change Password
                    </button>
                </div>

                {/* Active Sessions & Devices */}
                <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] space-y-3">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Active Sessions & Devices</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Manage devices currently logged into your FreelanceHub account.</p>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                        {securityPrefs.devices.length > 0 ? (
                            securityPrefs.devices.map((d) => {
                                const isMac = d.name.toLowerCase().includes("mac");
                                const isPhone = d.name.toLowerCase().includes("phone") || d.name.toLowerCase().includes("mobile");
                                return (
                                    <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            {isMac ? (
                                                <div className="p-2 bg-slate-100 dark:bg-zinc-900 rounded-[7px] text-slate-600 dark:text-zinc-400">
                                                    <Laptop size={16} />
                                                </div>
                                            ) : isPhone ? (
                                                <div className="p-2 bg-slate-100 dark:bg-zinc-900 rounded-[7px] text-slate-600 dark:text-zinc-400">
                                                    <Phone size={16} />
                                                </div>
                                            ) : (
                                                <div className="p-2 bg-slate-100 dark:bg-zinc-900 rounded-[7px] text-slate-600 dark:text-zinc-400">
                                                    <Globe size={16} />
                                                </div>
                                            )}
                                            <span className="text-sm font-semibold text-slate-800 dark:text-zinc-200">{d.name} <span className="text-slate-500 dark:text-zinc-400 font-normal">• {d.browser}</span></span>
                                        </div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="text-xs bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold uppercase px-2.5 py-1 rounded-[7px]">{d.status}</span>
                                            {d.status !== "Current Session" && (
                                                <button 
                                                    type="button"
                                                    onClick={() => handleRevokeDevice(d.id)}
                                                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2 py-1 rounded-[7px] text-xs font-bold uppercase tracking-wider cursor-pointer border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-zinc-900 transition-all active:scale-95"
                                                >
                                                    Revoke
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-4 text-xs font-medium text-slate-500">
                                No active trusted devices found.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
