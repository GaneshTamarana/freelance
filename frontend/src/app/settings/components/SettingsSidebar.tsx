import React from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { SettingsMode, getSectionsForMode } from "@/config/settingsTabs";

interface SettingsSidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    mode: SettingsMode;
    /** When true, renders a pinned workspace switcher link below all tab sections */
    isDualRole?: boolean;
}

export function SettingsSidebar({ activeTab, setActiveTab, mode, isDualRole = false }: SettingsSidebarProps) {
    const router = useRouter();
    const sections = getSectionsForMode(mode);

    const switchTarget = mode === "seller" ? "/client/settings" : "/seller/settings";
    const switchLabel  = mode === "seller" ? "Switch to Client Settings" : "Switch to Seller Settings";

    return (
        <aside className="w-full lg:w-[260px] shrink-0 lg:sticky lg:top-24 z-30 font-sans">
            <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-3 shadow-2xs flex lg:flex-col gap-4 overflow-x-auto lg:overflow-x-visible whitespace-nowrap lg:whitespace-normal scrollbar-none">
                {sections.map((section, idx) => (
                    <div key={idx} className="flex lg:flex-col gap-1 w-full shrink-0">
                        <span className="hidden lg:block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-3 pt-1 pb-1">
                            {section.title}
                        </span>
                        <div className="flex lg:flex-col gap-1 w-full">
                            {section.items.map((cat) => {
                                const IconComp = cat.icon;
                                const isActive = activeTab === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => setActiveTab(cat.id)}
                                        className={`relative flex items-center gap-3 px-3 py-2.5 rounded-[9px] text-sm transition-all text-left shrink-0 lg:w-full outline-none cursor-pointer border-none bg-transparent ${
                                            isActive
                                                ? "text-white font-semibold"
                                                : "text-slate-600 dark:text-zinc-300 font-medium hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                                        }`}
                                    >
                                        {isActive && (
                                            <motion.div
                                                layoutId="activeTabBackground"
                                                className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-[9px] z-0"
                                                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                            />
                                        )}
                                        <IconComp
                                            size={16}
                                            strokeWidth={isActive ? 2.2 : 1.8}
                                            className={`shrink-0 relative z-10 transition-colors ${
                                                isActive ? "text-white" : "text-slate-500 dark:text-zinc-400"
                                            }`}
                                        />
                                        <span className="relative z-10">{cat.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}

                {/* ── Workspace Switcher ─────────────────────────────────── */}
                {/* Pinned below all tab sections; visible only for dual-role users.
                    Not a tab item — lives outside SETTINGS_TAB_SECTIONS intentionally
                    so it never appears in filtered tab lists or active-tab logic. */}
                {isDualRole && (
                    <div className="hidden lg:block w-full mt-1 pt-3 border-t border-slate-100 dark:border-zinc-800">
                        <button
                            onClick={() => router.push(switchTarget)}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[9px] text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 transition-all cursor-pointer outline-none bg-transparent"
                        >
                            <span className="flex items-center gap-2">
                                <ArrowLeftRight size={13} strokeWidth={2.2} className="shrink-0" />
                                {switchLabel}
                            </span>
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}
