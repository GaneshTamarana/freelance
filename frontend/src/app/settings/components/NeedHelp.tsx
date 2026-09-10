import React from "react";
import { Phone, HelpCircle, ArrowUpRight } from "lucide-react";

interface NeedHelpProps {
    router: any;
}

export function NeedHelp({ router }: NeedHelpProps) {
    return (
        <div className="bg-indigo-50/20 border border-indigo-50/40 rounded-xl p-5 space-y-4 shadow-sm">
            <div>
                <h4 className="text-xs font-black text-slate-900">Need Help?</h4>
                <p className="text-[10px] text-slate-550 font-semibold mt-0.5">We're here to support you</p>
            </div>
            <div className="flex flex-col gap-2.5">
                <button 
                    onClick={() => router.push("/support")} 
                    className="w-full h-10 bg-white border border-slate-100 hover:border-slate-200 hover:bg-slate-50 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center justify-between px-4 transition-all shadow-sm group/btn cursor-pointer"
                >
                    <div className="flex items-center gap-2">
                        <Phone size={13} className="text-indigo-500" />
                        <span className="text-slate-700 group-hover/btn:text-indigo-650 transition-colors">Contact Support</span>
                    </div>
                    <ArrowUpRight size={10} className="text-slate-400 group-hover/btn:text-indigo-500 transition-colors" />
                </button>
                <button 
                    onClick={() => router.push("/support")} 
                    className="w-full h-10 bg-white border border-slate-100 hover:border-slate-200 hover:bg-slate-50 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center justify-between px-4 transition-all shadow-sm group/btn cursor-pointer"
                >
                    <div className="flex items-center gap-2">
                        <HelpCircle size={13} className="text-indigo-500" />
                        <span className="text-slate-700 group-hover/btn:text-indigo-650 transition-colors">Open Support Center</span>
                    </div>
                    <ArrowUpRight size={10} className="text-slate-400 group-hover/btn:text-indigo-500 transition-colors" />
                </button>
            </div>
        </div>
    );
}
