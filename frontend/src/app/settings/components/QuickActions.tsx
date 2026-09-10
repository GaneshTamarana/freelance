import React from "react";
import { Lock, ShoppingBag, Landmark, Download, Key, ChevronRight, Zap } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

interface QuickActionsProps {
    setIsPasswordModalOpen: (open: boolean) => void;
    setActiveTab: (tab: string) => void;
    router: any;
    handleExportData?: () => void;
}

export function QuickActions({
    setIsPasswordModalOpen,
    setActiveTab,
    router,
    handleExportData
}: QuickActionsProps) {
    const { data: session } = useSession();
    const roles = (session?.user as any)?.roles || [];
    const isFreelancer = roles.includes("freelancer") || roles.includes("seller");
    const portfolioUrl = isFreelancer ? "/seller/portfolio-project" : "/client/profile/edit";

    return (
        <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#F5F3FF] flex items-center justify-center text-[#7C3AED]">
                    <Zap size={16} strokeWidth={2} />
                </div>
                <h4 className="text-[15px] font-bold text-[#0F172A] tracking-tight">Quick Actions</h4>
            </div>
            <div className="flex flex-col gap-5.5">
                <button 
                    onClick={() => { setIsPasswordModalOpen(true); toast.info("Password update modal opened"); }} 
                    className="w-full text-left flex items-center justify-between group/action cursor-pointer py-1 border-none bg-transparent"
                >
                    <div className="flex items-center gap-4">
                        <Lock size={16} strokeWidth={2} className="text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors" />
                        <span className="text-[13px] font-semibold text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors">Change Password</span>
                    </div>
                    <ChevronRight size={14} strokeWidth={2} className="text-[#3B82F6] opacity-80 group-hover/action:opacity-100 transition-all" />
                </button>

                <button 
                    onClick={() => router.push(portfolioUrl)} 
                    className="w-full text-left flex items-center justify-between group/action cursor-pointer py-1 border-none bg-transparent"
                >
                    <div className="flex items-center gap-4">
                        <ShoppingBag size={16} strokeWidth={2} className="text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors" />
                        <span className="text-[13px] font-semibold text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors">Update Profile</span>
                    </div>
                    <ChevronRight size={14} strokeWidth={2} className="text-[#3B82F6] opacity-80 group-hover/action:opacity-100 transition-all" />
                </button>

                <button 
                    onClick={() => {
                        if (isFreelancer) {
                            router.push("/seller/settings");
                        } else {
                            setActiveTab("client");
                        }
                        toast.info("Verify bank and payment details");
                    }} 
                    className="w-full text-left flex items-center justify-between group/action cursor-pointer py-1 border-none bg-transparent"
                >
                    <div className="flex items-center gap-4">
                        <Landmark size={16} strokeWidth={2} className="text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors" />
                        <span className="text-[13px] font-semibold text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors">Verify Bank Account</span>
                    </div>
                    <ChevronRight size={14} strokeWidth={2} className="text-[#3B82F6] opacity-80 group-hover/action:opacity-100 transition-all" />
                </button>

                <button 
                    onClick={() => {
                        if (handleExportData) {
                            handleExportData();
                        } else {
                            setActiveTab("account");
                            toast.info("Preparing data download archive...");
                        }
                    }} 
                    className="w-full text-left flex items-center justify-between group/action cursor-pointer py-1 border-none bg-transparent"
                >
                    <div className="flex items-center gap-4">
                        <Download size={16} strokeWidth={2} className="text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors" />
                        <span className="text-[13px] font-semibold text-[#1E293B] group-hover/action:text-[#7C3AED] transition-colors">Download My Data</span>
                    </div>
                    <ChevronRight size={14} strokeWidth={2} className="text-[#3B82F6] opacity-80 group-hover/action:opacity-100 transition-all" />
                </button>
            </div>
        </div>
    );
}
