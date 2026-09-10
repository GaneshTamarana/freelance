import React from "react";
import { Search, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import HeaderAvatarSidebar from "@/app/_shared/HeaderAvatarSidebar";

interface SettingsHeaderProps {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    filteredSearchResults: Array<{ term: string; category: string; label: string }>;
    handleSearchItemClick: (category: string) => void;
    router: any;
    mode?: "client" | "seller";
    backUrl?: string;
}

export function SettingsHeader({
    searchQuery,
    setSearchQuery,
    filteredSearchResults,
    handleSearchItemClick,
    router,
    mode = "client",
    backUrl
}: SettingsHeaderProps) {
    const targetUrl = backUrl || (mode === "seller" ? "/seller/marketplace" : "/client/marketplace");

    return (
        <>
            {/* Custom Settings Header Navbar (Help & Support Style with Search) */}
            <div className="w-full bg-slate-50/80 border-b border-slate-200/60 sticky top-0 z-50 backdrop-blur-md">
                <div className="max-w-[1440px] mx-auto min-h-16 py-3 px-4 sm:px-6 md:px-8 lg:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* Left: Back Button & Title/Subtext */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push(targetUrl)}
                            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-[#0F172A] hover:text-indigo-650 flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-sm border-none bg-transparent"
                            aria-label="Go Back"
                        >
                            <ArrowLeft size={16} strokeWidth={2.5} />
                        </button>
                        <div className="flex flex-col">
                            <span className="text-xl sm:text-2xl font-black text-[#0A0A0A] tracking-tight leading-tight">Settings</span>
                            <span className="text-[10px] sm:text-xs text-slate-500 font-semibold leading-none mt-1">
                                Manage your account, preferences, payments and more.
                            </span>
                        </div>
                    </div>

                    {/* Right: Search Settings & Avatar */}
                    <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                        {/* Search settings input inside top bar */}
                        <div className="w-64 sm:w-[360px] relative z-25">
                            <div className="relative">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search settings..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-body-sm font-medium outline-none transition-all placeholder:text-slate-400"
                                />
                            </div>

                            {/* Search Results Dropdown Overlay */}
                            <AnimatePresence>
                                {searchQuery.trim() && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className="absolute right-0 top-full mt-2 w-full bg-white border border-slate-100 rounded-xl shadow-xl z-55 overflow-hidden max-h-[260px] overflow-y-auto"
                                    >
                                        <div className="p-2.5 bg-slate-50 border-b border-slate-100 text-[9px] font-black uppercase tracking-wider text-slate-400">
                                            Search results ({filteredSearchResults.length})
                                        </div>
                                        {filteredSearchResults.length > 0 ? (
                                            filteredSearchResults.map((res, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => handleSearchItemClick(res.category)}
                                                    className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-50 text-left transition-colors border-b border-slate-55 last:border-b-0 cursor-pointer"
                                                >
                                                    <span className="text-xs font-bold text-slate-705">{res.label}</span>
                                                    <span className="text-[9px] bg-slate-105 text-slate-500 font-extrabold uppercase tracking-wider px-2 py-0.5 rounded">
                                                        {res.category}
                                                    </span>
                                                </button>
                                            ))
                                        ) : (
                                            <div className="p-5 text-center text-xs font-bold text-slate-400">
                                                No settings match your query.
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <HeaderAvatarSidebar size={9} />
                    </div>
                </div>
            </div>
        </>
    );
}
