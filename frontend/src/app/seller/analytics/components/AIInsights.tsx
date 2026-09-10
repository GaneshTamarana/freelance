"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles, TrendingUp, DollarSign, Zap, Star, ArrowRight,
    AlertCircle, Info, ChevronDown, ChevronUp,
} from "lucide-react";

// ─── Data model ─────────────────────────────────────────────────────────────

export interface AIInsight {
    id: string;
    title: string;
    description: string;
    priority: "high" | "medium" | "low";
    category: "pricing" | "engagement" | "delivery" | "growth";
    action?: string;
    impact?: string; // e.g. "+₹8,000/month"
}

// ─── Mock data (replace with real API response in Phase 3) ──────────────────

// TODO: Replace with real AI recommendations from backend /freelance/ai/insights endpoint
const MOCK_INSIGHTS: AIInsight[] = [
    {
        id: "1",
        title: "React Dashboard gig gaining traction",
        description: "Your React Dashboard gig gained 18% more impressions this month. Consider increasing your starting price by ₹2,000.",
        priority: "high",
        category: "pricing",
        action: "Update pricing",
        impact: "+₹8,000/mo",
    },
    {
        id: "2",
        title: "Faster than 92% of sellers",
        description: "Your average response time of 1h puts you ahead of 92% of sellers. Highlight this in your gig descriptions.",
        priority: "medium",
        category: "engagement",
        action: "Update gig bio",
        impact: "+12% conversion",
    },
    {
        id: "3",
        title: "Spring Boot gig underpriced",
        description: "Similar Spring Boot gigs on the platform charge 8–15% more for comparable delivery times.",
        priority: "high",
        category: "pricing",
        action: "Adjust pricing",
        impact: "+₹5,500/mo",
    },
    {
        id: "4",
        title: "Highest CTR in UI Design",
        description: "You have the highest click-through rate in the UI Design category this week. Keep your portfolio updated.",
        priority: "low",
        category: "growth",
    },
];

// TODO: Fetch expected monthly earnings from /freelance/orders/me/analytics
const EXPECTED_MONTHLY = 68000;

// ─── Helper maps ─────────────────────────────────────────────────────────────

const PRIORITY_CONFIG = {
    high:   { label: "High Priority",   color: "text-rose-600",   bg: "bg-rose-50",   dot: "bg-rose-400" },
    medium: { label: "Medium Priority", color: "text-amber-600",  bg: "bg-amber-50",  dot: "bg-amber-400" },
    low:    { label: "Low Priority",    color: "text-emerald-600", bg: "bg-emerald-50", dot: "bg-emerald-400" },
};

const CATEGORY_CONFIG = {
    pricing:    { icon: DollarSign, color: "text-indigo-500", bg: "bg-indigo-50" },
    engagement: { icon: Zap,        color: "text-amber-500",  bg: "bg-amber-50"  },
    delivery:   { icon: TrendingUp, color: "text-emerald-500",bg: "bg-emerald-50"},
    growth:     { icon: Star,       color: "text-purple-500", bg: "bg-purple-50" },
};

// ─── Sub-component: Single Insight Card ─────────────────────────────────────

function InsightCard({ insight, index }: { insight: AIInsight; index: number }) {
    const priority = PRIORITY_CONFIG[insight.priority];
    const category = CATEGORY_CONFIG[insight.category];
    const CatIcon = category.icon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="group p-4 rounded-xl border border-gray-100 hover:border-indigo-100 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 bg-white cursor-pointer"
        >
            <div className="flex items-start gap-3">
                {/* Category icon */}
                <div className={`w-8 h-8 rounded-lg ${category.bg} ${category.color} flex items-center justify-center shrink-0 mt-0.5`}>
                    <CatIcon size={14} strokeWidth={2.5} />
                </div>

                <div className="flex-1 min-w-0">
                    {/* Title + priority badge */}
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-body-sm font-bold text-slate-900 leading-tight">
                            {insight.title}
                        </span>
                        <span className={`shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${priority.bg} ${priority.color}`}>
                            <span className={`w-1 h-1 rounded-full ${priority.dot}`} />
                            {insight.priority}
                        </span>
                    </div>

                    {/* Description */}
                    <p className="text-caption text-slate-500 leading-relaxed mb-2.5">
                        {insight.description}
                    </p>

                    {/* Footer: action + impact */}
                    <div className="flex items-center justify-between gap-2">
                        {insight.action && (
                            <button className="flex items-center gap-1 text-caption font-extrabold text-indigo-600 hover:text-indigo-700 uppercase tracking-wider transition-colors group-hover:gap-2 border-0 bg-transparent cursor-pointer p-0">
                                {insight.action} <ArrowRight size={12} />
                            </button>
                        )}
                        {insight.impact && (
                            <span className="text-caption font-mono tabular-nums font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100/60">
                                {insight.impact}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface AIInsightsProps {
    analytics?: any; // from useSellerAnalytics
}

export function AIInsights({ analytics }: AIInsightsProps) {
    const [expanded, setExpanded] = useState(false);
    const visibleInsights = expanded ? MOCK_INSIGHTS : MOCK_INSIGHTS.slice(0, 2);

    // TODO: Derive expected monthly from analytics.chartData or AI endpoint
    const expectedMonthly = analytics?.expectedMonthly ?? EXPECTED_MONTHLY;

    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-gray-50">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm">
                            <Sparkles size={14} className="text-white" />
                        </div>
                        <div>
                            <h3 className="text-body-reg font-extrabold text-slate-900 leading-tight">AI Insights</h3>
                            <span className="text-overline font-semibold uppercase tracking-wider text-slate-400 block">
                                RECOMMENDATIONS
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-caption font-semibold text-slate-400">
                        <Info size={14} />
                        <span className="hidden sm:block font-bold uppercase tracking-wider">Updated today</span>
                    </div>
                </div>
            </div>

            {/* Expected monthly earnings card */}
            <div className="mx-5 sm:mx-6 mt-4 mb-4 p-4 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-overline font-bold uppercase tracking-wider text-indigo-500 block mb-0.5">
                            Expected This Month
                        </span>
                        <span className="text-heading-h4 font-extrabold font-mono tabular-nums text-slate-900">
                            ₹{expectedMonthly.toLocaleString("en-IN")}
                        </span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center">
                        <TrendingUp size={18} className="text-indigo-500" />
                    </div>
                </div>
                <div className="flex items-center gap-1 mt-2">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">
                        +14% vs last month
                    </span>
                    {/* TODO: Replace with actual month-over-month calculation */}
                </div>
            </div>

            {/* Insights list */}
            <div className="flex flex-col gap-2.5 px-5 sm:px-6 pb-2">
                <AnimatePresence mode="wait">
                    {visibleInsights.map((insight, i) => (
                        <InsightCard key={insight.id} insight={insight} index={i} />
                    ))}
                </AnimatePresence>
            </div>

            {/* Expand / collapse */}
            {MOCK_INSIGHTS.length > 2 && (
                <button
                    onClick={() => setExpanded(!expanded)}
                    className="flex items-center justify-center gap-1.5 py-3 text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-indigo-600 transition-colors border-t border-gray-50 mt-2"
                >
                    {expanded ? (
                        <><ChevronUp size={13} /> Show Less</>
                    ) : (
                        <><ChevronDown size={13} /> {MOCK_INSIGHTS.length - 2} More Insights</>
                    )}
                </button>
            )}
        </div>
    );
}
