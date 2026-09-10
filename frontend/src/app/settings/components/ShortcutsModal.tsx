import React from "react";
import { Keyboard, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ShortcutsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-100 flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white border border-slate-100 rounded-xl p-6 w-full max-w-sm shadow-2xl relative space-y-4"
                    >
                        <button 
                            onClick={onClose}
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-655 cursor-pointer border-none bg-transparent"
                        >
                            <X size={18} />
                        </button>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                            <Keyboard size={16} className="text-indigo-650" /> Keyboard Shortcuts
                        </h3>
                        <div className="space-y-2.5 divide-y divide-slate-100 text-xs">
                            <div className="flex items-center justify-between py-2">
                                <span className="font-semibold text-slate-600">Search Settings bar</span>
                                <kbd className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px] font-bold">Shift + S</kbd>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <span className="font-semibold text-slate-600">Save Configuration changes</span>
                                <kbd className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px] font-bold">Ctrl + S</kbd>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <span className="font-semibold text-slate-600">Toggle active view panels</span>
                                <kbd className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px] font-bold">Tab</kbd>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <span className="font-semibold text-slate-600">Close active modal</span>
                                <kbd className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded font-mono text-[10px] font-bold">Esc</kbd>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
