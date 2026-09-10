import React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SaveChangesBarProps {
    hasUnsavedChanges: boolean;
    handleDiscard: () => void;
    handleSaveAll: () => void;
}

export function SaveChangesBar({
    hasUnsavedChanges,
    handleDiscard,
    handleSaveAll
}: SaveChangesBarProps) {
    return (
        <AnimatePresence>
            {hasUnsavedChanges && (
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 50 }}
                    className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4"
                >
                    <div className="bg-slate-900 border border-slate-800 text-white rounded-xl py-2.5 px-4 md:px-5 shadow-2xl flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                            <span className="text-xs font-bold text-slate-200">You have unsaved changes</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <button
                                onClick={handleDiscard}
                                className="px-3 py-1.5 hover:bg-white/10 rounded-xl text-xs font-bold transition-all text-slate-400 hover:text-white cursor-pointer border-none bg-transparent"
                            >
                                Discard
                            </button>
                            <button
                                onClick={handleSaveAll}
                                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-lg shadow-indigo-600/25 cursor-pointer border-none"
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
