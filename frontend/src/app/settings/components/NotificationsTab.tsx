import React from "react";
import { WaterRippleCheckbox } from "./WaterRippleCheckbox";
import { NotifPrefs, CommPrefs } from "@/types/settings";
import { Volume2, Play } from "lucide-react";

interface NotificationsTabProps {
    state: {
        notifPrefs: NotifPrefs;
        setNotifPrefs: (prefs: NotifPrefs) => void;
        commPrefs?: CommPrefs;
        setCommPrefs?: (prefs: CommPrefs) => void;
        playTestSound?: (type: string) => void;
        triggerChange: () => void;
    };
}

export function NotificationsTab({ state }: NotificationsTabProps) {
    const {
        notifPrefs,
        setNotifPrefs,
        commPrefs,
        setCommPrefs,
        playTestSound,
        triggerChange
    } = state;

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Notification Preferences
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                    Manage how and when you receive system and message alerts.
                </p>
            </div>
            
            {/* Desktop View: Table layout */}
            <div className="hidden sm:block w-full overflow-x-auto scrollbar-none">
                <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                            <th className="py-3 px-3">Category</th>
                            <th className="py-3 px-3 text-center">Email</th>
                            <th className="py-3 px-3 text-center">Push / Web</th>
                            <th className="py-3 px-3 text-center">SMS</th>
                            <th className="py-3 px-3 text-center">Sound Alert</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.keys(notifPrefs).map((key) => {
                            const typedKey = key as keyof NotifPrefs;
                            return (
                                <tr key={key} className="border-b border-slate-100 dark:border-zinc-800/60 hover:bg-slate-50/50 dark:hover:bg-zinc-900/40 transition-colors">
                                    <td className="py-3.5 px-3 text-sm font-bold text-slate-900 dark:text-zinc-100 capitalize">{key}</td>
                                    <td className="py-3.5 px-3 text-center">
                                        <WaterRippleCheckbox 
                                            checked={notifPrefs[typedKey].email}
                                            onChange={(val) => { 
                                                setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], email: val}}); 
                                                triggerChange(); 
                                            }}
                                        />
                                    </td>
                                    <td className="py-3.5 px-3 text-center">
                                        <WaterRippleCheckbox 
                                            checked={notifPrefs[typedKey].push}
                                            onChange={(val) => { 
                                                setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], push: val}}); 
                                                triggerChange(); 
                                            }}
                                        />
                                    </td>
                                    <td className="py-3.5 px-3 text-center">
                                        <WaterRippleCheckbox 
                                            checked={notifPrefs[typedKey].sms}
                                            onChange={(val) => { 
                                                setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], sms: val}}); 
                                                triggerChange(); 
                                            }}
                                        />
                                    </td>
                                    <td className="py-3.5 px-3 text-center">
                                        <WaterRippleCheckbox 
                                            checked={notifPrefs[typedKey].sound}
                                            onChange={(val) => { 
                                                setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], sound: val}}); 
                                                triggerChange(); 
                                            }}
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile View: Cards layout */}
            <div className="block sm:hidden space-y-4">
                {Object.keys(notifPrefs).map((key) => {
                    const typedKey = key as keyof NotifPrefs;
                    return (
                        <div key={key} className="bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] p-4 space-y-3">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 capitalize border-b border-slate-200 dark:border-zinc-800 pb-2">
                                {key} Preferences
                            </h4>
                            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                                <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2.5 rounded-[9px] border border-slate-200 dark:border-zinc-700">
                                    <span>Email</span>
                                    <WaterRippleCheckbox 
                                        checked={notifPrefs[typedKey].email}
                                        onChange={(val) => { 
                                            setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], email: val}}); 
                                            triggerChange(); 
                                        }}
                                    />
                                </div>
                                <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2.5 rounded-[9px] border border-slate-200 dark:border-zinc-700">
                                    <span>Push / Web</span>
                                    <WaterRippleCheckbox 
                                        checked={notifPrefs[typedKey].push}
                                        onChange={(val) => { 
                                            setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], push: val}}); 
                                            triggerChange(); 
                                        }}
                                    />
                                </div>
                                <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2.5 rounded-[9px] border border-slate-200 dark:border-zinc-700">
                                    <span>SMS</span>
                                    <WaterRippleCheckbox 
                                        checked={notifPrefs[typedKey].sms}
                                        onChange={(val) => { 
                                            setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], sms: val}}); 
                                            triggerChange(); 
                                        }}
                                    />
                                </div>
                                <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2.5 rounded-[9px] border border-slate-200 dark:border-zinc-700">
                                    <span>Sound Alert</span>
                                    <WaterRippleCheckbox 
                                        checked={notifPrefs[typedKey].sound}
                                        onChange={(val) => { 
                                            setNotifPrefs({...notifPrefs, [typedKey]: {...notifPrefs[typedKey], sound: val}}); 
                                            triggerChange(); 
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Session & Call Alert Ringtone Card */}
            {commPrefs && setCommPrefs && (
                <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                        <div>
                            <div className="flex items-center gap-2">
                                <Volume2 size={16} className="text-indigo-600 dark:text-indigo-400" />
                                <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Session & Call Alert Ringtone</h4>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Audible chime when a consultation session goes live or a message arrives.</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center w-full sm:w-auto">
                            <select 
                                value={commPrefs.ringtone}
                                onChange={(e) => { setCommPrefs({...commPrefs, ringtone: e.target.value}); triggerChange(); }}
                                className="w-full sm:w-auto h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-medium text-slate-900 dark:text-zinc-100 outline-none cursor-pointer"
                            >
                                <option value="standard_chime.mp3">Standard Chime</option>
                                <option value="soft_pulse.mp3">Soft Pulse</option>
                                <option value="classic_telephone.mp3">Classic Bell</option>
                            </select>
                            {playTestSound && (
                                <button 
                                    type="button"
                                    onClick={() => playTestSound(commPrefs.ringtone)}
                                    className="px-4 h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[9px] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-2xs border-none cursor-pointer shrink-0"
                                >
                                    <Play size={13} fill="white" /> Test Sound
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
