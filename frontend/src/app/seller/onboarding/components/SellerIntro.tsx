import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight, ArrowLeft, ShieldCheck, Award, Globe, Wallet } from 'lucide-react';

interface SellerIntroProps {
    onStart: () => void;
    onBack: () => void;
}

export default function SellerIntro({ onStart, onBack }: SellerIntroProps) {
    return (
        <motion.div
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -16 }}
            className="w-full min-h-screen bg-[#F7F8FA]"
        >
            {/* Hero */}
            <div className="relative h-[400px] sm:h-[500px] md:h-[640px] flex items-center justify-center overflow-hidden px-8 sm:px-12 md:px-20">
                {/* Background Image with Overlay */}
                <div className="absolute inset-0 z-0 scale-105">
                    <Image
                        src="/images/seller.png"
                        alt="Background"
                        fill
                        className="object-cover opacity-90"
                        priority
                    />
                </div>

                {/* Back Button */}
                <button
                    onClick={onBack}
                    className="absolute top-6 left-6 z-20 flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-md border border-slate-200/50 hover:bg-white text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow active:scale-95 cursor-pointer"
                >
                    <ArrowLeft size={14} strokeWidth={2.5} />
                    Back to Marketplace
                </button>

                <div className="relative z-10 max-w-[1600px] mx-auto text-center pt-8 sm:pt-10 px-4 sm:px-6 md:px-8">
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="text-[32px] sm:text-[48px] md:text-[68px] font-black text-[#111111] tracking-tight leading-[1.05] mb-4 sm:mb-8"
                    >
                        Turn your skills<br />
                        into income.
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1, duration: 0.6 }}
                        className="text-[13px] sm:text-[15px] md:text-[17px] font-medium text-gray-400 max-w-md mx-auto leading-relaxed mb-6 sm:mb-12"
                    >
                        Join thousands of freelancers who are building their dream careers on the world's most curated creative platform.
                    </motion.p>

                    <motion.button
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2, duration: 0.6 }}
                        onClick={onStart}
                        className="inline-flex items-center gap-2 sm:gap-3 px-6 sm:px-10 py-3 sm:py-4.5 bg-gradient-to-r from-blue-600 to-indigo-500 text-white rounded-[14px] sm:rounded-[20px] text-[11px] sm:text-[13px] font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:scale-[1.02] transition-all group"
                    >
                        Get Started
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                </div>
            </div>

            {/* Stats Bar */}
            <div className="relative z-20 -mt-8 sm:-mt-10 mb-12 sm:mb-20">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.8 }}
                    className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8"
                >
                    <div className="bg-white/90 backdrop-blur-2xl rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-white/50 py-3 sm:py-5 px-4 sm:px-10 md:px-20 flex items-center justify-between gap-2 sm:gap-0">
                        {[
                            { value: "10K+", label: "Active Sellers" },
                            { value: "₹15Cr+", label: "Paid Out" },
                            { value: "4.9★", label: "Avg. Rating" },
                        ].map((stat) => (
                            <div key={stat.label} className="text-center">
                                <div className="text-base sm:text-2xl font-black text-[#111111] mb-0 sm:mb-1">{stat.value}</div>
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-black/40">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>

            {/* How it works Section */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 mt-10 sm:mt-20 pb-16 md:pb-32">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-8 mb-12 md:mb-24">
                    {[
                        {
                            step: "01",
                            title: "Build your profile",
                            desc: "Add your portfolio, social links, and professional experience to stand out to premium clients.",
                        },
                        {
                            step: "02",
                            title: "Create your first gig",
                            desc: "Define your services, set your own prices, and showcase what makes your work unique.",
                        },
                        {
                            step: "03",
                            title: "Deliver & get paid",
                            desc: "Work with global clients through our secure portal and receive payments instantly upon completion.",
                        },
                    ].map((card, i) => (
                        <motion.div
                            key={card.step}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="bg-white rounded-[2rem] sm:rounded-[40px] p-8 sm:p-10 shadow-[0_8px_30px_rgba(0,0,0,0.02)] border border-gray-50 relative group flex flex-col items-start text-left"
                        >
                            <span className="text-[56px] sm:text-[72px] font-black text-slate-250/70 group-hover:text-blue-100/50 transition-colors leading-none block mb-4 sm:mb-6 select-none">{card.step}</span>
                            <h3 className="text-lg sm:text-[20px] font-black text-[#111111] mb-3 sm:mb-4 tracking-tight">{card.title}</h3>
                            <p className="text-[13px] sm:text-[15px] font-medium text-gray-400 leading-relaxed">{card.desc}</p>
                        </motion.div>
                    ))}
                </div>

                {/* "Everything you need" Section */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-white rounded-[2.5rem] sm:rounded-[48px] p-8 sm:p-12 md:p-16 shadow-[0_20px_80px_rgba(0,0,0,0.03)] border border-gray-50 flex flex-col lg:flex-row items-start text-left gap-10 md:gap-16"
                >
                    <div className="flex-1 text-left">
                        <h3 className="text-[26px] sm:text-[36px] font-black text-[#111111] leading-[1.1] mb-4 sm:mb-6 tracking-tight">Everything you need<br className="hidden sm:block" /> to succeed</h3>
                        <p className="text-[14px] sm:text-[16px] font-medium text-gray-400 leading-relaxed max-w-sm mx-auto lg:mx-0">
                            FreelanceHub handles payments, disputes, and buyer trust — so you can focus on your craft.
                        </p>
                    </div>
                    <div className="w-full lg:w-[50%] grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 sm:gap-y-10">
                        {[
                            { icon: ShieldCheck, label: "Secure Payments" },
                            { icon: Award,       label: "Seller Levels" },
                            { icon: Globe,       label: "Global Reach" },
                            { icon: Wallet,      label: "Fast Payouts" },
                        ].map((b, i) => (
                            <div key={i} className="flex items-center gap-4 sm:gap-5">
                                <div className="w-9 h-9 sm:w-11 sm:h-11 bg-blue-50 rounded-[12px] sm:rounded-[14px] flex items-center justify-center text-blue-500 shadow-sm shadow-blue-500/5">
                                    <b.icon size={16} />
                                </div>
                                <span className="text-[10px] sm:text-[11px] font-black text-[#111111] uppercase tracking-[0.16em]">{b.label}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Bottom CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mt-20 sm:mt-40 text-center pb-20"
                >
                    <h2 className="text-[32px] sm:text-[48px] font-black text-[#111111] mb-8 sm:mb-14 tracking-tight">Ready to start earning?</h2>
                    <button
                        onClick={onStart}
                        className="inline-flex items-center justify-center px-8 sm:px-16 py-4 sm:py-6 bg-gradient-to-r from-blue-600 to-indigo-500 text-white rounded-[16px] sm:rounded-[24px] text-[11px] sm:text-[14px] font-black uppercase tracking-[0.2em] sm:tracking-[0.25em] shadow-2xl shadow-blue-500/20 hover:shadow-blue-500/30 hover:scale-[1.02] transition-all group"
                    >
                        Start Your Seller Journey
                    </button>
                </motion.div>
            </div>
        </motion.div>
    );
}
