import React from "react";
import { CommPrefs } from "@/types/settings";

interface CommunicationTabProps {
    state: {
        commPrefs: CommPrefs;
        setCommPrefs: (prefs: CommPrefs) => void;
        playTestSound: (type: string) => void;
        triggerChange: () => void;
    };
}

export function CommunicationTab({ state }: CommunicationTabProps) {
    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Communication & Audio Preferences
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-1">
                    Configure alert tones, chat chimes, and consultation session sounds.
                </p>
            </div>
            
            <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] text-xs font-medium text-slate-500 dark:text-zinc-400">
                All audio ringtone options and call chimes have been unified into the <strong className="text-slate-800 dark:text-zinc-200">Notifications</strong> section.
            </div>
        </div>
    );
}
