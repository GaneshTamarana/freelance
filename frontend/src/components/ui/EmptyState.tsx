"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface EmptyStateProps {
    icon?: LucideIcon;
    imageSrc?: string;
    title: string;
    description: string;
    actionLabel?: string;
    actionHref?: string;
    action?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
    showGlow?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
    icon: Icon,
    imageSrc,
    title,
    description,
    actionLabel,
    actionHref,
    action,
    children,
    className = "",
    showGlow = true
}) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className={`relative overflow-hidden py-6 sm:py-8 px-6 flex flex-col items-center justify-center text-center ${className}`}
        >
            {/* Layered ambient background */}
            {showGlow && (
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-400/5 rounded-full blur-[120px]" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(30,98,255,0.03),transparent_70%)]" />
                </div>
            )}

            {/* Icon / Image */}
            <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
                className="relative mb-3 flex justify-center items-center"
            >
                {/* Pulsing outer glow */}
                {showGlow && (
                    <div className="absolute inset-0 rounded-3xl bg-blue-500/10 blur-2xl scale-125" />
                )}
                
                {imageSrc ? (
                    <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                        <img
                            src={imageSrc}
                            alt={title}
                            className="w-full h-full object-contain drop-shadow-md"
                        />
                    </div>
                ) : Icon ? (
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-white backdrop-blur-md border border-white/60 shadow-[0_8px_32px_rgba(30,98,255,0.08)] flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                        <Icon className="w-8 h-8 sm:w-10 sm:h-10 text-blue-600" strokeWidth={1.5} />
                    </div>
                ) : null}
            </motion.div>

            {/* Text */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.5 }}
                className="relative z-10 max-w-sm mx-auto"
            >
                <h3 className="text-xl sm:text-2xl font-bold mb-2 text-slate-800 tracking-tight">
                    {title}
                </h3>
                <p className="text-slate-500 text-xs sm:text-[14px] leading-relaxed font-medium mb-5 whitespace-pre-line">
                    {description}
                </p>
            </motion.div>

            {/* CTA */}
            {action ? (
                <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.4 }}
                    className="relative z-10"
                >
                    {action}
                </motion.div>
            ) : actionLabel && actionHref ? (
                <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.4 }}
                    className="relative z-10"
                >
                    <Link
                        href={actionHref}
                        className="group inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-md shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all duration-300"
                    >
                        {actionLabel}
                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-300" />
                    </Link>
                </motion.div>
            ) : null}
            {children}
        </motion.div>
    );
};
