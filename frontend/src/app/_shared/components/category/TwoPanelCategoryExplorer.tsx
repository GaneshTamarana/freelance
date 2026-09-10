"use client";

import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ChevronLeft, Sparkles, ArrowRight
} from "lucide-react";
import {
  CATEGORY_EXPLORER_DATA,
  MainCategory,
  ServiceGroup
} from "./categoryNavigationData";

interface TwoPanelCategoryExplorerProps {
  onClose?: () => void;
  initialCategorySlug?: string;
}

export default function TwoPanelCategoryExplorer({
  onClose,
  initialCategorySlug = "graphics-design"
}: TwoPanelCategoryExplorerProps) {
  // Main Category state
  const [selectedCatSlug, setSelectedCatSlug] = useState<string>(initialCategorySlug);

  // Scroll ref for top main categories bar & rAF auto-scroll ref
  const topTabsRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const isClickStoppedRef = useRef<boolean>(false);

  const stopAutoScroll = React.useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const startAutoScroll = React.useCallback((direction: "left" | "right") => {
    stopAutoScroll();
    if (isClickStoppedRef.current) return;

    const speed = direction === "left" ? -4 : 4;

    const step = () => {
      if (topTabsRef.current && !isClickStoppedRef.current) {
        topTabsRef.current.scrollLeft += speed;
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        stopAutoScroll();
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  }, [stopAutoScroll]);

  // Clean up animation frame on unmount
  React.useEffect(() => {
    return () => {
      stopAutoScroll();
    };
  }, [stopAutoScroll]);

  const scrollTopTabs = (direction: "left" | "right") => {
    if (topTabsRef.current) {
      const amount = direction === "left" ? -280 : 280;
      topTabsRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  const handleArrowMouseEnter = (direction: "left" | "right") => {
    isClickStoppedRef.current = false;
    startAutoScroll(direction);
  };

  const handleArrowMouseLeave = () => {
    stopAutoScroll();
    isClickStoppedRef.current = false;
  };

  const handleArrowClick = (direction: "left" | "right") => {
    isClickStoppedRef.current = true;
    stopAutoScroll();
    scrollTopTabs(direction);
  };

  // Active Main Category Object
  const activeCategory: MainCategory = useMemo(() => {
    return (
      CATEGORY_EXPLORER_DATA.find((c) => c.slug === selectedCatSlug) ||
      CATEGORY_EXPLORER_DATA[0]
    );
  }, [selectedCatSlug]);

  // Active Service Group state (defaults to first group of selected category)
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    activeCategory.groups[0]?.id || ""
  );

  // When active category changes, default to its first group
  const handleSelectCategory = (slug: string) => {
    setSelectedCatSlug(slug);
    const cat = CATEGORY_EXPLORER_DATA.find((c) => c.slug === slug);
    if (cat && cat.groups.length > 0) {
      setSelectedGroupId(cat.groups[0].id);
    }
  };

  // Active Group Object
  const activeGroup: ServiceGroup = useMemo(() => {
    return (
      activeCategory.groups.find((g) => g.id === selectedGroupId) ||
      activeCategory.groups[0]
    );
  }, [activeCategory, selectedGroupId]);

  // Mobile Drill-down Navigation State
  const [mobileView, setMobileView] = useState<"categories" | "groups" | "services">("categories");
  const [mobileActiveCat, setMobileActiveCat] = useState<MainCategory>(activeCategory);
  const [mobileActiveGroup, setMobileActiveGroup] = useState<ServiceGroup>(activeGroup);

  return (
    <div className="w-full bg-white dark:bg-zinc-900 rounded-md shadow-xl border border-slate-200/80 dark:border-zinc-800/90 overflow-hidden text-slate-900 dark:text-zinc-100 font-plus-jakarta select-none">

      {/* ─────────────────────────────────────────────────────────────
          1. TOP HEADER BAR: Standardized Text Category Tabs (14px / text-sm)
         ───────────────────────────────────────────────────────────── */}
      <div className="relative z-20 border-b border-slate-100 dark:border-zinc-800/80 bg-slate-50/70 dark:bg-zinc-900/80 backdrop-blur-xs py-2.5 px-3 md:px-4 flex items-center justify-between gap-2">

        {/* Left Scroll Arrow */}
        <button
          type="button"
          onMouseEnter={() => handleArrowMouseEnter("left")}
          onMouseLeave={handleArrowMouseLeave}
          onClick={() => handleArrowClick("left")}
          className="hidden md:flex p-1.5 rounded-md bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-slate-500 hover:text-slate-800 dark:hover:text-zinc-100 shadow-2xs hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable Main Category Tabs (text-sm font-semibold / font-bold) */}
        <div
          ref={topTabsRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 px-0.5 flex-1 min-w-0 font-plus-jakarta"
        >
          {CATEGORY_EXPLORER_DATA.map((cat) => {
            const isSelected = cat.slug === activeCategory.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onMouseEnter={() => handleSelectCategory(cat.slug)}
                onClick={() => handleSelectCategory(cat.slug)}
                className={`group flex items-center px-4 py-2 rounded-md border transition-all duration-150 shrink-0 cursor-pointer text-left font-plus-jakarta ${isSelected
                    ? "bg-brand-primary text-white border-brand-primary shadow-2xs font-bold text-sm"
                    : "bg-white dark:bg-zinc-800/60 text-slate-700 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-700/60 hover:bg-brand-primary/10 dark:hover:bg-brand-primary/20 hover:text-brand-primary dark:hover:text-brand-primary-light hover:border-brand-primary/40 font-semibold text-sm"
                  }`}
              >
                <span className="whitespace-nowrap transition-colors">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Scroll Arrow */}
        <button
          type="button"
          onMouseEnter={() => handleArrowMouseEnter("right")}
          onMouseLeave={handleArrowMouseLeave}
          onClick={() => handleArrowClick("right")}
          className="hidden md:flex p-1.5 rounded-md bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-slate-500 hover:text-slate-800 dark:hover:text-zinc-100 shadow-2xs hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. DESKTOP TWO-PANEL EXPLORER (Comfortable h-[420px] Height)
         ───────────────────────────────────────────────────────────── */}
      <div className="hidden md:flex h-[420px] overflow-hidden">

        {/* ── LEFT PANEL: Service Groups Navigation Rail ── */}
        <div className="w-[235px] lg:w-[250px] shrink-0 border-r border-slate-100 dark:border-zinc-800/80 bg-slate-50/40 dark:bg-zinc-900/40 p-3 flex flex-col h-full font-plus-jakarta">

          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-3 py-1 shrink-0">
            <span>Service Groups</span>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-zinc-800 font-bold text-slate-600 dark:text-zinc-400">
              {activeCategory.groups.length}
            </span>
          </div>

          {/* Scrollable Group List (Standardized text-sm with pb-6 to avoid clipping) */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1 space-y-1 mt-1.5 pb-6 [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 hover:[&::-webkit-scrollbar-thumb]:bg-brand-primary/60 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
            {activeCategory.groups.map((group) => {
              const isSelected = group.id === activeGroup?.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onMouseEnter={() => setSelectedGroupId(group.id)}
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm font-plus-jakarta transition-all duration-150 flex items-center justify-between cursor-pointer ${isSelected
                      ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light font-bold shadow-2xs"
                      : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100/70 dark:hover:bg-zinc-800/50 hover:text-slate-900 dark:hover:text-zinc-100 font-medium"
                    }`}
                >
                  <span className="truncate">{group.title}</span>
                  <ChevronRight
                    className={`w-4 h-4 transition-transform duration-150 shrink-0 ${isSelected
                        ? "text-brand-primary dark:text-brand-primary-light translate-x-0.5"
                        : "text-slate-400 dark:text-zinc-600 opacity-0 group-hover:opacity-100"
                      }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT PANEL: Services Grid & Dynamic Popular Section ── */}
        <div className="flex-1 flex flex-col justify-between h-full p-5 lg:p-6 overflow-hidden bg-white dark:bg-zinc-900 font-plus-jakarta">

          {/* Top Services Scroll Area */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1 pb-3 [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 hover:[&::-webkit-scrollbar-thumb]:bg-brand-primary/60 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
            {/* Active Group Header */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <h4 className="text-lg font-bold font-plus-jakarta text-slate-900 dark:text-zinc-50 tracking-tight">
                  {activeGroup?.title || activeCategory.name}
                </h4>
                <span className="text-xs font-semibold font-plus-jakarta text-slate-400 dark:text-zinc-500">
                  ({activeGroup?.services.length || 0} services)
                </span>
              </div>

              <Link
                href={`/category/${activeCategory.slug}`}
                onClick={onClose}
                className="text-xs font-bold font-plus-jakarta text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors flex items-center gap-1"
              >
                <span>Browse all {activeCategory.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Services Grid (Standardized text-sm font-medium) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeGroup?.id || activeCategory.slug}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.12 }}
                className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 font-plus-jakarta"
              >
                {activeGroup?.services.map((service) => (
                  <Link
                    key={service}
                    href={`/category/${activeCategory.slug}?service=${encodeURIComponent(service)}`}
                    onClick={onClose}
                    className="group/item flex items-center justify-between py-2 px-2.5 -mx-2 rounded-md text-sm font-medium font-plus-jakarta text-slate-700 dark:text-zinc-300 hover:text-brand-primary dark:hover:text-brand-primary-light hover:font-semibold hover:bg-brand-primary/10 dark:hover:bg-brand-primary/20 transition-all cursor-pointer"
                  >
                    <span className="truncate">{service}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-600 opacity-0 group-hover/item:opacity-100 group-hover/item:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── DYNAMIC POPULAR SHORTCUTS SECTION (Pinned at bottom) ── */}
          <div className="shrink-0 mt-auto pt-3 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center gap-2.5 text-xs font-plus-jakarta">
            <div className="flex items-center gap-1.5 font-bold font-plus-jakarta text-slate-900 dark:text-zinc-100 mr-1 shrink-0">
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500/20" />
              <span>Popular in {activeCategory.name}:</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeCategory.slug}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="flex items-center gap-2 flex-wrap font-plus-jakarta"
              >
                {activeCategory.popularServices.map((popItem, idx) => (
                  <React.Fragment key={popItem}>
                    <Link
                      href={`/category/${activeCategory.slug}?service=${encodeURIComponent(popItem)}`}
                      onClick={onClose}
                      className="text-[13px] font-semibold font-plus-jakarta text-slate-600 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light hover:underline transition-colors"
                    >
                      {popItem}
                    </Link>
                    {idx < activeCategory.popularServices.length - 1 && (
                      <span className="text-slate-300 dark:text-zinc-700 font-bold">·</span>
                    )}
                  </React.Fragment>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MOBILE DRILL-DOWN INTERFACE
         ───────────────────────────────────────────────────────────── */}
      <div className="block md:hidden p-4 font-plus-jakarta">
        {/* Tier 1: Main Categories List */}
        {mobileView === "categories" && (
          <div className="space-y-2 max-h-[360px] overflow-y-auto overflow-x-hidden pr-1 [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1 pb-1 font-plus-jakarta">
              Select Category
            </div>
            {CATEGORY_EXPLORER_DATA.map((cat) => {
              const CatIcon = cat.icon;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setMobileActiveCat(cat);
                    setMobileView("groups");
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 text-sm font-bold font-plus-jakarta hover:text-brand-primary transition-colors"
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className="w-8 h-8 rounded-md bg-white dark:bg-zinc-800 text-brand-primary dark:text-brand-primary-light flex items-center justify-center shrink-0 shadow-2xs">
                      <CatIcon className="w-4 h-4" />
                    </div>
                    <span className="truncate font-bold text-sm">{cat.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* Tier 2: Service Groups List */}
        {mobileView === "groups" && (
          <div className="space-y-2 max-h-[360px] overflow-y-auto overflow-x-hidden pr-1 [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
            <button
              type="button"
              onClick={() => setMobileView("categories")}
              className="flex items-center gap-1 text-xs font-bold font-plus-jakarta text-brand-primary dark:text-brand-primary-light mb-2 px-1"
            >
              <ChevronLeft className="w-4 h-4" /> All Categories
            </button>

            <div className="text-xs font-bold font-plus-jakarta text-slate-900 dark:text-zinc-100 px-1 pb-1">
              {mobileActiveCat.name} — Service Groups
            </div>

            {mobileActiveCat.groups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setMobileActiveGroup(group);
                  setMobileView("services");
                }}
                className="w-full flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 text-sm font-semibold font-plus-jakarta hover:text-brand-primary transition-colors"
              >
                <span className="truncate">{group.title}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}

        {/* Tier 3: Services List */}
        {mobileView === "services" && (
          <div className="space-y-2 max-h-[360px] overflow-y-auto overflow-x-hidden pr-1 [scrollbar-width:thin] [scrollbar-color:var(--color-brand-primary)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-brand-primary/30 [&::-webkit-scrollbar-thumb]:rounded-full" data-lenis-prevent>
            <button
              type="button"
              onClick={() => setMobileView("groups")}
              className="flex items-center gap-1 text-xs font-bold font-plus-jakarta text-brand-primary dark:text-brand-primary-light mb-2 px-1"
            >
              <ChevronLeft className="w-4 h-4" /> {mobileActiveCat.name} Groups
            </button>

            <div className="text-xs font-bold font-plus-jakarta text-slate-900 dark:text-zinc-100 px-1 pb-1">
              {mobileActiveGroup.title} Services
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {mobileActiveGroup.services.map((service) => (
                <Link
                  key={service}
                  href={`/category/${mobileActiveCat.slug}?service=${encodeURIComponent(service)}`}
                  onClick={onClose}
                  className="flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 text-sm font-medium font-plus-jakarta text-slate-700 dark:text-zinc-300 hover:text-brand-primary transition-colors"
                >
                  <span>{service}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
