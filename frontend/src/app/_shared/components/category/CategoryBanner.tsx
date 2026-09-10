"use client";

import React from "react";
import { Sparkles, Star, TrendingUp, Users } from "lucide-react";

interface CategoryBannerProps {
  name: string;
  tagline: string;
  gradient?: string;
  stat?: string;
}

export default function CategoryBanner({
  name,
  tagline,
  gradient = "from-brand-primary to-brand-primary-hover",
  stat = "1,200+"
}: CategoryBannerProps) {
  return (
    <div className={`relative w-full rounded-2xl overflow-hidden bg-gradient-to-r ${gradient} p-6 md:p-8 shadow-sm text-white select-none font-plus-jakarta`}>
      {/* Decorative SVG pattern */}
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
        <svg width="100%" height="100%" className="w-full h-full">
          <pattern id="dot-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="1" fill="white" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#dot-grid)" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/80">Talent Pool</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
            {name}
          </h2>
          <p className="text-sm font-medium text-white/80 max-w-xl leading-relaxed">
            {tagline}
          </p>
        </div>

        {/* Compact stats grid */}
        <div className="flex flex-row flex-wrap gap-4 shrink-0">
          <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2 flex flex-col justify-center min-w-[100px]">
            <span className="text-xs text-white/70 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-white" /> Active
            </span>
            <span className="text-lg font-black mt-0.5">{stat}</span>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2 flex flex-col justify-center min-w-[100px]">
            <span className="text-xs text-white/70 font-semibold flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" /> Rated
            </span>
            <span className="text-lg font-black mt-0.5">4.9/5.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
