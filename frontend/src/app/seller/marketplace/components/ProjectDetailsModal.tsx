"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { 
    X, Clock, DollarSign, Star, Briefcase, 
    User, ShieldCheck, CheckCircle2, MapPin, 
    Globe, Calendar, Send, Info, ChevronRight,
    ArrowRight, Bookmark, Share2, Award, Zap
} from "lucide-react";
import { getAvatarUrl } from "@/lib/utils";

interface ProjectDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: any;
    onPropose: (project: any) => void;
}

export default function ProjectDetailsModal({ isOpen, onClose, project, onPropose }: ProjectDetailsModalProps) {
    const [mounted, setMounted] = useState(false);
    const router = useRouter();

    useEffect(() => {
        setMounted(true);
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    if (!mounted || !project) return null;

    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-6 lg:p-8">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-[#0A0A0A]/40 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 30 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="relative w-full max-w-[840px] max-h-[90vh] bg-[#F8F9FD] rounded-2xl shadow-[0_32px_128px_rgba(0,0,0,0.18)] overflow-hidden font-sans border border-white/20"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Image/Pattern */}
                        <div className="absolute top-0 inset-x-0 h-36 bg-gradient-to-br from-indigo-600 via-blue-600 to-purple-600 opacity-10 pointer-events-none" />
                        
                        {/* Scrollable Container */}
                        <div className="relative z-10 flex flex-col h-full max-h-[90vh]">
                            
                            {/* Top Bar */}
                            <div className="flex items-center justify-between p-5 lg:px-8">
                                <div className="flex items-center gap-2.5">
                                    <div className="px-3 py-1 bg-white text-indigo-600 text-[9px] font-black uppercase tracking-widest rounded-full shadow-sm border border-indigo-50">
                                        Project Details
                                    </div>
                                    <div className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest rounded-full border border-emerald-100/50">
                                        Open for Proposals
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-9.5 h-9.5 rounded-full bg-white/80 backdrop-blur-md flex items-center justify-center text-gray-400 hover:text-[#0A0A0A] transition-all hover:scale-110 shadow-sm border border-white"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto no-scrollbar pb-8">
                                <div className="px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
                                    
                                    {/* Main Content */}
                                    <div className="space-y-8">
                                        {/* Title & Stats */}
                                        <div className="space-y-4">
                                            <h2 className="text-2xl font-bold text-[#0A0A0A] leading-[1.2] tracking-tight">
                                                {project.title}
                                            </h2>
                                            
                                            <div className="flex flex-wrap items-center gap-5">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Budget Range</span>
                                                    <span className="text-base font-bold text-indigo-600">
                                                        ₹{(project.budgetMin || project.budget?.min || 0).toLocaleString()} - ₹{(project.budgetMax || project.budget?.max || 0).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="w-[1px] h-6 bg-gray-200" />
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Est. Duration</span>
                                                    <span className="text-xs font-bold text-[#0A0A0A] flex items-center gap-1.5">
                                                        <Clock size={12} className="text-blue-500" /> {project.durationDays || project.duration || "N/A"} Days
                                                    </span>
                                                </div>
                                                <div className="w-[1px] h-6 bg-gray-200" />
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Posted</span>
                                                    <span className="text-xs font-semibold text-gray-500">
                                                        {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : "Recently"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <section className="bg-white rounded-xl p-6 shadow-sm border border-black/[0.03]">
                                            <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-300 mb-4 flex items-center gap-2">
                                                <Info size={14} className="text-indigo-500" /> Project overview
                                            </h3>
                                            <div 
                                                className="text-gray-600 text-xs font-medium leading-[1.7] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-1 [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-xs [&_code]:text-blue-600 [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:my-2"
                                                dangerouslySetInnerHTML={{ __html: project.description }}
                                            />
                                        </section>

                                        {/* Skills Required */}
                                        <section>
                                            <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-4 ml-1">Required Expertise</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {project.skillsRequired?.map((tag: string, i: number) => (
                                                    <span 
                                                        key={i} 
                                                        className="px-4 py-2 bg-white text-[10px] font-bold text-gray-500 uppercase tracking-wider rounded-lg border border-black/[0.05] shadow-sm hover:border-indigo-100 hover:text-indigo-600 transition-all cursor-default"
                                                     >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </section>

                                        {/* Bottom Actions for Mobile */}
                                        <div className="lg:hidden pt-6">
                                            <button 
                                                onClick={() => onPropose(project)}
                                                className="w-full h-11 bg-[#0A0A0A] text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow shadow-indigo-500/10 active:scale-95 transition-all"
                                            >
                                                Propose Now <Send size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Sidebar: Client Info */}
                                    <div className="space-y-6">
                                        <div 
                                            onClick={() => {
                                            const clientId = (project.clientId as any)?._id || (project.clientId as any)?.id || project.clientId;
                                            onClose();
                                            if (clientId) {
                                                router.push(`/profile/client/${clientId}?view=client`);
                                            }
                                        }}
                                            className="bg-white rounded-xl p-5 shadow border border-black/[0.03] space-y-6 cursor-pointer hover:border-indigo-500/20 transition-all group/client"
                                        >
                                            <div className="space-y-3">
                                                <h3 className="text-[9px] font-bold uppercase tracking-wider text-gray-300 group-hover/client:text-indigo-400 transition-colors">About the Client</h3>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center overflow-hidden text-white font-bold text-base shadow group-hover/client:scale-105 transition-transform shrink-0">
                                                        {(project.clientId as any)?.avatar ? (
                                                            <img 
                                                                src={getAvatarUrl((project.clientId as any).avatar)} 
                                                                alt="Client" 
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            ((project.clientId as any)?.firstName?.[0] || 'C').toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h4 className="text-sm font-bold text-[#0A0A0A] tracking-tight group-hover/client:text-indigo-600 transition-colors truncate">
                                                            {(project.clientId as any)?.firstName 
                                                                ? `${(project.clientId as any).firstName} ${(project.clientId as any).lastName || ''}`.trim()
                                                                : "View Client Profile"}
                                                        </h4>
                                                        <div className="flex items-center gap-1 mt-0.5 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
                                                            <Star size={10} className="fill-amber-400 text-amber-400" />
                                                            {project.clientRating || "4.8"} <span className="opacity-40">/</span> 5.0
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-3.5">
                                                <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500 group-hover/client:text-indigo-500/70 transition-colors">
                                                    <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                                                    Payment Method Verified
                                                </div>
                                                <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500 group-hover/client:text-indigo-500/70 transition-colors">
                                                    <ShieldCheck size={14} className="text-blue-500 shrink-0" />
                                                    Identity Verified
                                                </div>
                                                <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500 group-hover/client:text-indigo-500/70 transition-colors">
                                                    <Briefcase size={14} className="text-gray-300 shrink-0" />
                                                    14 Projects Posted
                                                </div>
                                                <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500 group-hover/client:text-indigo-500/70 transition-colors">
                                                    <MapPin size={14} className="text-gray-300 shrink-0" />
                                                    {(project.clientId as any)?.city || "Worldwide Remote"}
                                                </div>
                                                <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500 group-hover/client:text-indigo-500/70 transition-colors">
                                                    <Calendar size={14} className="text-gray-300 shrink-0" />
                                                    Member since Oct 2024
                                                </div>
                                            </div>

                                            <div className="h-[1px] bg-slate-50" />

                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-300">Current Interest</span>
                                                    <span className="text-xs font-bold text-[#0A0A0A]">{project.proposalCount || 0} Proposals</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-300">Experience Needed</span>
                                                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Expert Level</span>
                                                </div>
                                            </div>

                                            {/* View Profile CTA */}
                                            <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                                                <span className="text-[8px] font-bold text-gray-300 uppercase tracking-wider">Click card for details</span>
                                                <div className="flex items-center gap-1 text-indigo-500 group-hover/client:gap-1.5 transition-all">
                                                    <span className="text-[9px] font-bold uppercase tracking-wider">View Profile</span>
                                                    <ArrowRight size={10} />
                                                </div>
                                            </div>

                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onPropose(project);
                                                }}
                                                className="w-full h-10 bg-[#0A0A0A] text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-indigo-600 shadow active:scale-95 transition-all group"
                                            >
                                                Propose Now 
                                                <Send size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                            </button>
                                        </div>

                                        {/* Security Verification */}
                                        <div className="bg-gradient-to-br from-indigo-700 to-indigo-900 rounded-xl p-5 text-white space-y-3 shadow">
                                            <Award size={24} className="opacity-50" />
                                            <h4 className="text-[9px] font-bold uppercase tracking-wider">FreelanceHub Protected</h4>
                                            <p className="text-[10px] font-medium leading-relaxed text-indigo-100/70">
                                                Funds for this project will be held in escrow. Work with confidence knowing your payment is secured.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return createPortal(modalContent, document.body);
}
