import React, { useState } from "react";
import { Lock, X, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface PasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    passwordData: { current: string; newPass: string; confirm: string };
    setPasswordData: (data: { current: string; newPass: string; confirm: string }) => void;
    onSubmit: (e: React.FormEvent) => void;
}

export function PasswordModal({
    isOpen,
    onClose,
    passwordData,
    setPasswordData,
    onSubmit
}: PasswordModalProps) {
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-100 flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white border border-slate-100 rounded-xl p-6 w-full max-w-md shadow-2xl relative space-y-4 font-plus-jakarta"
                    >
                        <button 
                            onClick={onClose}
                            className="absolute right-4 top-4 text-slate-400 hover:text-slate-655 cursor-pointer border-none bg-transparent"
                        >
                            <X size={18} />
                        </button>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                            <Lock size={16} className="text-indigo-650" /> Update Password
                        </h3>
                        <form onSubmit={onSubmit} className="space-y-3.5">
                            {/* Current Password */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[9px] font-black uppercase text-slate-450 tracking-wider">Current Password</label>
                                <div className="relative w-full">
                                    <input 
                                        type={showCurrent ? "text" : "password"}
                                        value={passwordData.current}
                                        onChange={(e) => setPasswordData({...passwordData, current: e.target.value})}
                                        className="w-full h-10 pl-3 pr-10 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold outline-none focus:border-indigo-600 focus:bg-white transition-colors"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrent(!showCurrent)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent p-0 flex items-center justify-center transition-colors"
                                        title={showCurrent ? "Hide password" : "Show password"}
                                    >
                                        {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            {/* New Password */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[9px] font-black uppercase text-slate-450 tracking-wider">New Password</label>
                                <div className="relative w-full">
                                    <input 
                                        type={showNew ? "text" : "password"}
                                        value={passwordData.newPass}
                                        onChange={(e) => setPasswordData({...passwordData, newPass: e.target.value})}
                                        className="w-full h-10 pl-3 pr-10 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold outline-none focus:border-indigo-600 focus:bg-white transition-colors"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNew(!showNew)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent p-0 flex items-center justify-center transition-colors"
                                        title={showNew ? "Hide password" : "Show password"}
                                    >
                                        {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            {/* Confirm New Password */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[9px] font-black uppercase text-slate-450 tracking-wider">Confirm New Password</label>
                                <div className="relative w-full">
                                    <input 
                                        type={showConfirm ? "text" : "password"}
                                        value={passwordData.confirm}
                                        onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})}
                                        className="w-full h-10 pl-3 pr-10 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold outline-none focus:border-indigo-600 focus:bg-white transition-colors"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm(!showConfirm)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent p-0 flex items-center justify-center transition-colors"
                                        title={showConfirm ? "Hide password" : "Show password"}
                                    >
                                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <button 
                                type="submit"
                                className="w-full h-10.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider active:scale-95 transition-all shadow-md border-none cursor-pointer mt-2"
                            >
                                Update Password
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
