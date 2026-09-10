"use client";

import React from "react";
import Link from "next/link";
import {
  Code2,
  Palette,
  Bot,
  Megaphone,
  Edit3,
  Clapperboard,
  Music,
  Briefcase,
  Wallet,
  Database,
  Camera,
  Scale,
  Sparkles,
  ArrowRight,
  TrendingUp
} from "lucide-react";

const ALL_CATEGORIES = [
  {
    icon: Code2,
    label: "Programming & Tech",
    slug: "programming-tech",
    desc: "Web, Software & Mobile Apps",
    count: "60,000+ services",
    color: "bg-blue-50 text-[#0066FF] dark:bg-blue-950/60 dark:text-blue-400 border-blue-100 dark:border-blue-900/50",
    tags: ["Web Dev", "React & Next.js", "Python", "Mobile Apps", "Custom APIs"],
  },
  {
    icon: Palette,
    label: "Graphics & Design",
    slug: "graphics-design",
    desc: "UI/UX, Logos & Art Direction",
    count: "82,000+ services",
    color: "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 border-purple-100 dark:border-purple-900/50",
    tags: ["UI/UX Design", "Logo Design", "Design Systems", "Illustration", "Brand Guides"],
  },
  {
    icon: Bot,
    label: "AI Services & Agents",
    slug: "ai-services",
    desc: "LLMs, Prompts & AI Workflows",
    count: "24,000+ services",
    color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400 border-cyan-100 dark:border-cyan-900/50",
    tags: ["Custom GPTs", "AI Agents", "Prompt Engineering", "Fine-Tuning", "RAG"],
  },
  {
    icon: Megaphone,
    label: "Digital Marketing",
    slug: "digital-marketing",
    desc: "SEO, Social & PPC Campaigns",
    count: "45,000+ services",
    color: "bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400 border-orange-100 dark:border-orange-900/50",
    tags: ["SEO Audit", "Meta Ads", "Google Ads", "Content Strategy", "Growth"],
  },
  {
    icon: Edit3,
    label: "Writing & Translation",
    slug: "writing-translation",
    desc: "Articles, Copy & Localization",
    count: "32,000+ services",
    color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50",
    tags: ["Blog Posts", "Copywriting", "Proofreading", "Translation", "Technical Docs"],
  },
  {
    icon: Clapperboard,
    label: "Video & Animation",
    slug: "video-animation",
    desc: "Editing, 3D VFX & Motion Graphics",
    count: "38,000+ services",
    color: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border-rose-100 dark:border-rose-900/50",
    tags: ["Video Editing", "Reels & Shorts", "3D Motion", "Explainer Videos", "VFX"],
  },
  {
    icon: Music,
    label: "Music & Audio",
    slug: "music-audio",
    desc: "Voice Over, Beats & Audio Mixing",
    count: "18,000+ services",
    color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400 border-violet-100 dark:border-violet-900/50",
    tags: ["Voice Over", "Sound Design", "Audio Mixing", "Podcast Editing", "Custom Beats"],
  },
  {
    icon: Briefcase,
    label: "Business & Consulting",
    slug: "business-consulting",
    desc: "Strategy, Legal & Operations",
    count: "22,000+ services",
    color: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400 border-sky-100 dark:border-sky-900/50",
    tags: ["Business Plans", "Financial Models", "Pitch Decks", "HR & Hiring", "Legal Docs"],
  },
  {
    icon: Database,
    label: "Data & Analytics",
    slug: "data-analytics",
    desc: "Dashboards, SQL & Data Pipelines",
    count: "15,000+ services",
    color: "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400 border-teal-100 dark:border-teal-900/50",
    tags: ["PowerBI & Tableau", "Data Pipelines", "SQL Queries", "Web Scraping", "Analytics"],
  },
  {
    icon: Wallet,
    label: "Finance & Accounting",
    slug: "finance-accounting",
    desc: "Bookkeeping, Tax & Valuations",
    count: "11,000+ services",
    color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border-amber-100 dark:border-amber-900/50",
    tags: ["Bookkeeping", "Financial Models", "Tax Preparation", "QuickBooks", "Valuations"],
  },
  {
    icon: Camera,
    label: "Photography & Creative",
    slug: "photography",
    desc: "Product, Portraits & Retouching",
    count: "14,000+ services",
    color: "bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400 border-fuchsia-100 dark:border-fuchsia-900/50",
    tags: ["Product Photos", "Retouching", "E-commerce Shoots", "Image Clean-up", "Presets"],
  },
  {
    icon: Scale,
    label: "Legal Services",
    slug: "legal-services",
    desc: "Contracts, Terms & Compliance",
    count: "8,000+ services",
    color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50",
    tags: ["NDAs & Contracts", "Privacy Policy & GDPR", "Terms of Service", "IP & Trademark"],
  },
];

export default function CategoriesSection() {
  return (
    <section id="categories" className="py-16 sm:py-20 bg-slate-50/60 dark:bg-zinc-900/30 font-plus-jakarta border-y border-slate-200/80 dark:border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Verified experts across every domain
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-zinc-400 font-medium">
            Browse pre-vetted freelance professionals delivering guaranteed results.
          </p>
        </div>

        {/* 12-Card High-Density Category Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {ALL_CATEGORIES.map((c) => {
            const Icon = c.icon;
            return (
              <Link
                href={`/category/${c.slug}`}
                key={c.slug}
                className="bg-[#eaf4ff]/90 dark:bg-zinc-900 border border-[#cbe4fe] dark:border-zinc-800 hover:border-[#0066FF] dark:hover:border-[#3385FF] hover:bg-[#e1f0fe] rounded-2xl p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden"
              >
                <div>
                  {/* Top Row: Icon + Service count */}
                  <div className="flex items-center justify-between gap-3 mb-3.5">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-105 shadow-xs ${c.color}`}>
                      <Icon size={19} strokeWidth={2.2} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                      {c.count}
                    </span>
                  </div>

                  {/* Title & Headline */}
                  <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-zinc-100 group-hover:text-[#0066FF] dark:group-hover:text-[#3385FF] transition-colors leading-tight mb-1 flex items-center justify-between">
                    <span>{c.label}</span>
                    <ArrowRight size={14} className="text-slate-400 group-hover:text-[#0066FF] group-hover:translate-x-1 transition-all opacity-0 group-hover:opacity-100 shrink-0" />
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium line-clamp-1 mb-3.5">
                    {c.desc}
                  </p>

                  {/* Popular Service Chips (Strictly Single Line with Trim) */}
                  <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#d8ebfe] dark:border-zinc-800/80 overflow-hidden whitespace-nowrap">
                    {c.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-[#cbe4fe] dark:border-zinc-700/60 truncate shrink-0 max-w-[115px] shadow-2xs"
                      >
                        {tag}
                      </span>
                    ))}
                    {c.tags.length > 2 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-[#cbe4fe] dark:border-zinc-700 shrink-0 shadow-2xs">
                        +{c.tags.length - 2}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
