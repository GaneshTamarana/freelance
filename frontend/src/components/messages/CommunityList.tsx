"use client";

import { useEffect, useState } from "react";
import { useCommunity } from "@/hooks/chat/useCommunity";
import { motion, AnimatePresence } from "framer-motion";
import { Users, ChevronDown, ChevronRight, Hash, Megaphone, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export default function CommunityList() {
    const { communities, fetchCommunities, isLoading } = useCommunity();
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const router = useRouter();

    useEffect(() => {
        fetchCommunities();
    }, [fetchCommunities]);

    const toggleExpand = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
    };

    if (isLoading && communities.length === 0) {
        return <div className="px-4 py-2 text-sm text-slate-400">Loading communities...</div>;
    }

    if (communities.length === 0) {
        return (
            <div className="px-5 py-4 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center mb-3 text-blue-500">
                    <Users size={20} />
                </div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">No Communities</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 px-2">Join or create a community to bring your groups together.</p>
                <div className="flex flex-col w-full gap-2">
                    <button
                        onClick={() => router.push('/dashboard/messages/communities/create')}
                        className="w-full py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                        Create a Community
                    </button>
                    <button
                        onClick={() => router.push('/dashboard/messages/communities/examples')}
                        className="w-full py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                    >
                        See example communities
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mb-2">
            <div className="px-5 py-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Communities</h3>
                <button
                    onClick={() => router.push('/dashboard/messages/communities/create')}
                    className="text-slate-400 hover:text-blue-500 transition-colors"
                >
                    <Plus size={16} />
                </button>
            </div>
            <div className="space-y-1">
                {communities.map((community) => {
                    const isExpanded = !!expanded[community._id];
                    return (
                        <div key={community._id} className="flex flex-col">
                            {/* Community Header */}
                            <div
                                onClick={() => router.push(`/dashboard/messages/communities/${community._id}`)}
                                className="group flex items-center gap-3 px-4 py-2 mx-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl transition-colors"
                            >
                                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden ring-1 ring-white/50 dark:ring-slate-800 shrink-0">
                                    <Users size={18} className="text-slate-500 dark:text-slate-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-[14px] font-bold text-slate-800 dark:text-slate-200 truncate">
                                        {community.name}
                                    </h4>
                                </div>
                                <button
                                    onClick={(e) => toggleExpand(community._id, e)}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 rounded-md transition-colors"
                                >
                                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                            </div>

                            {/* Community Groups */}
                            <AnimatePresence>
                                {isExpanded && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="pl-[56px] pr-2 py-1 space-y-0.5">
                                            {community.groups?.map((group) => (
                                                <div
                                                    key={group._id}
                                                    onClick={() => router.push(`/dashboard/messages/${group._id}`)}
                                                    className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition-colors group/item"
                                                >
                                                    <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-100 dark:border-blue-500/20 shrink-0">
                                                        {group.type === 'announcement' ? <Megaphone size={12} /> : <Hash size={12} />}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h5 className="text-[13px] font-medium text-slate-700 dark:text-slate-300 truncate">
                                                            {group.name}
                                                        </h5>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    );
                })}
            </div>

            <div className="px-5 mt-2">
                <button
                    onClick={() => router.push('/dashboard/messages/communities/examples')}
                    className="text-[11px] text-blue-500 font-medium hover:underline"
                >
                    Discover example communities
                </button>
            </div>
        </div>
    );
}
