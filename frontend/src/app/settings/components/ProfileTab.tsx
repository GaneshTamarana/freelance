import React, { useState } from "react";
import { ArrowUpRight, Trash2, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { ProfilePrefs } from "@/types/settings";

interface ProfileTabProps {
    state: {
        profilePrefs: ProfilePrefs;
        setProfilePrefs: (prefs: ProfilePrefs) => void;
        customSocials: Array<{ id: string; platform: string; username: string }>;
        setCustomSocials: (socials: Array<{ id: string; platform: string; username: string }>) => void;
        router: any;
        triggerChange: () => void;
        mode?: string;
    };
}

export function ProfileTab({ state }: ProfileTabProps) {
    const [copied, setCopied] = useState(false);
    const pathname = usePathname();
    const {
        profilePrefs,
        setProfilePrefs,
        customSocials,
        setCustomSocials,
        router,
        triggerChange
    } = state;

    const { data: session } = useSession();
    const isSellerMode = state?.mode === "seller" || pathname?.startsWith("/seller");
    const editUrl = isSellerMode ? "/seller/profile" : "/client/profile/edit";

    const currentOrigin = typeof window !== "undefined" ? window.location.origin : "https://freelancehub.com";
    const userId = (session?.user as any)?.id || (session?.user as any)?._id || (session?.user as any)?.username || "me";
    const profileType = isSellerMode ? "seller" : "client";
    const fullProfileUrl = `${currentOrigin}/profile/${profileType}/${userId}`;

    const handleCopy = () => {
        if (typeof navigator !== "undefined") {
            navigator.clipboard.writeText(fullProfileUrl);
            setCopied(true);
            toast.success("Profile link copied to clipboard");
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <div className="bg-white border border-slate-200/80 dark:border-zinc-800 rounded-[9px] p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
                    Profile Preferences
                </h3>
                <button 
                    onClick={() => router.push(editUrl)}
                    className="w-full sm:w-auto px-4 h-9 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-indigo-600 rounded-[9px] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                    Open Profile Editor <ArrowUpRight size={14} className="text-indigo-600" />
                </button>
            </div>
            
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Public Profile Link</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Your public link to share with prospective clients.</p>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="flex-1 sm:flex-none px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-xs font-mono font-medium text-slate-700 dark:text-zinc-300 select-all truncate max-w-[220px] sm:max-w-[280px]">
                            {fullProfileUrl}
                        </div>
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="h-9 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-[9px] flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                            title="Copy public link"
                        >
                            {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                            <span>{copied ? "Copied" : "Copy"}</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px]">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Portfolio & Profile Visibility</h4>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">Control whether your portfolio and profile appear in search and marketplace discovery.</p>
                    </div>
                    <select
                        value={profilePrefs.portfolioVisibility}
                        onChange={(e) => { setProfilePrefs({...profilePrefs, portfolioVisibility: e.target.value}); triggerChange(); }}
                        className="w-full sm:w-auto h-10 px-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-semibold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer"
                    >
                        <option value="Public">Public (Marketplace & Search)</option>
                        <option value="Private">Private (Hidden from Search)</option>
                    </select>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 rounded-[9px] space-y-4">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Social Links</h4>
                    
                    <div className="space-y-4">
                        <AnimatePresence>
                            {customSocials.map((link, idx) => (
                                <motion.div 
                                    key={link.id}
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -5 }}
                                    transition={{ duration: 0.15 }}
                                    className="flex flex-col sm:flex-row sm:items-end gap-3 border-t border-slate-200/60 dark:border-zinc-800 first:border-none pt-3.5 first:pt-0"
                                >
                                    <div className="flex flex-col gap-1.5 w-full sm:w-1/3">
                                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">PLATFORM</span>
                                        <select
                                            value={link.platform}
                                            onChange={(e) => {
                                                const updated = [...customSocials];
                                                updated[idx].platform = e.target.value;
                                                setCustomSocials(updated);
                                                triggerChange();
                                            }}
                                            className="h-10 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-[9px] text-sm font-semibold text-slate-800 dark:text-zinc-100 outline-none w-full cursor-pointer"
                                        >
                                            <option value="LinkedIn">LinkedIn</option>
                                            <option value="Twitter">Twitter</option>
                                            <option value="GitHub">GitHub</option>
                                            <option value="Dribbble">Dribbble</option>
                                            <option value="Behance">Behance</option>
                                            <option value="YouTube">YouTube</option>
                                            <option value="Instagram">Instagram</option>
                                            <option value="Personal Website">Website</option>
                                        </select>
                                    </div>
                                    <div className="flex-1 flex flex-col gap-1.5">
                                        <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">PROFILE URL / HANDLE</span>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="text" 
                                                value={link.username}
                                                onChange={(e) => {
                                                    const updated = [...customSocials];
                                                    updated[idx].username = e.target.value;
                                                    setCustomSocials(updated);
                                                    triggerChange();
                                                }}
                                                placeholder="username or link"
                                                className="w-full h-10 px-3.5 rounded-[9px] text-sm font-medium outline-none bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-100"
                                            />
                                            <button 
                                                onClick={() => {
                                                    setCustomSocials(customSocials.filter(s => s.id !== link.id));
                                                    triggerChange();
                                                    toast.success(`${link.platform} link removed`);
                                                }}
                                                className="w-10 h-10 flex items-center justify-center border border-slate-200 dark:border-zinc-700 hover:border-red-300 text-slate-400 hover:text-red-600 rounded-[9px] bg-white dark:bg-zinc-900 transition-all active:scale-95 cursor-pointer shrink-0"
                                                title="Delete link"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>

                    <button
                        onClick={() => {
                            setCustomSocials([...customSocials, { id: Math.random().toString(), platform: "LinkedIn", username: "" }]);
                            triggerChange();
                        }}
                        className="w-full mt-2 h-10 border border-dashed border-slate-300 hover:border-indigo-500 rounded-[9px] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 text-slate-600 hover:text-indigo-600 bg-white hover:bg-indigo-50/20 transition-all cursor-pointer"
                    >
                        + Add Social Link
                    </button>
                </div>
            </div>
        </div>
    );
}
