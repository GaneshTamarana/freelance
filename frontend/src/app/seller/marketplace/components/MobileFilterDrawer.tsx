"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";

interface MobileFilterDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    minBudget: number | undefined;
    setMinBudget: (v: number | undefined) => void;
    maxBudget: number | undefined;
    setMaxBudget: (v: number | undefined) => void;
    selectedSkills: string[];
    setSelectedSkills: (v: string[]) => void;
}

export function MobileFilterDrawer({
    isOpen,
    onClose,
    minBudget,
    setMinBudget,
    maxBudget,
    setMaxBudget,
    selectedSkills,
    setSelectedSkills,
}: MobileFilterDrawerProps) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[60] lg:hidden">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="absolute bottom-0 left-0 w-full bg-white rounded-t-[40px] p-8 max-h-[90vh] overflow-y-auto"
                    >
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-black tracking-tight text-[#0A0A0A]">More Filters</h2>
                            <button onClick={onClose} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-10">
                            {/* Budget Range */}
                            <div className="space-y-4">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300">Budget Range (₹)</span>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest pl-1">Min</label>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={minBudget || ""}
                                            onChange={(e) => setMinBudget(e.target.value ? Number(e.target.value) : undefined)}
                                            className="w-full bg-gray-50 border border-gray-100 rounded-xl py-4 px-5 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/10"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest pl-1">Max</label>
                                        <input
                                            type="number"
                                            placeholder="50k+"
                                            value={maxBudget || ""}
                                            onChange={(e) => setMaxBudget(e.target.value ? Number(e.target.value) : undefined)}
                                            className="w-full bg-gray-50 border border-gray-100 rounded-xl py-4 px-5 text-sm font-black outline-none focus:ring-2 focus:ring-indigo-500/10"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Skills */}
                            <div className="space-y-4">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300">Skills</span>
                                <div className="relative">
                                    <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search and add skills..."
                                        className="w-full bg-gray-50 border border-gray-100 rounded-xl py-4 pl-11 pr-4 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500/10"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 pt-6">
                                <button
                                    onClick={onClose}
                                    className="w-full py-4 bg-[#0A0A0A] text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] active:scale-95 transition-all shadow-xl shadow-black/10"
                                >
                                    Apply Filters
                                </button>
                                <button
                                    onClick={() => {
                                        setMinBudget(undefined);
                                        setMaxBudget(undefined);
                                        setSelectedSkills([]);
                                        onClose();
                                    }}
                                    className="w-full py-4 bg-gray-50 text-gray-400 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] active:scale-95 transition-all"
                                >
                                    Clear All
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
