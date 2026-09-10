"use client";

import React, { useEffect, useState, useRef } from "react";
import { Search, Clock, TrendingUp, Sparkles, X, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onSelectSuggestion: (val: string) => void;
  suggestions?: string[];
}



const TRENDING_KEYWORDS = [
  "Next.js Developer",
  "Logo Redesign",
  "AI Chatbot integration",
  "SEO Content Writer",
  "UI/UX Figma Mobile",
  "Python Automation Scripts"
];

const POPULAR_SKILLS = [
  "React",
  "TailwindCSS",
  "Node.js",
  "Figma",
  "Copywriting",
  "SEO Optimization",
  "Machine Learning"
];

export default function SearchDropdown({
  isOpen,
  onClose,
  query,
  onSelectSuggestion,
  suggestions = []
}: SearchDropdownProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const loadRecentSearches = () => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("recent-searches");
    if (saved && saved.trim() && saved !== "undefined") {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed);
          return;
        }
      } catch (err) {
        console.error(err);
      }
    }
    setRecentSearches([]);
  };

  useEffect(() => {
    loadRecentSearches();
    const handleUpdate = () => loadRecentSearches();
    window.addEventListener("recent_searches_updated", handleUpdate);
    return () => window.removeEventListener("recent_searches_updated", handleUpdate);
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadRecentSearches();
    }
  }, [isOpen]);

  const saveSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const updated = [clean, ...recentSearches.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(updated);
    localStorage.setItem("recent-searches", JSON.stringify(updated));
    window.dispatchEvent(new Event("recent_searches_updated"));
  };

  const removeRecent = (e: React.MouseEvent, term: string) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = recentSearches.filter(x => x.toLowerCase() !== term.toLowerCase());
    setRecentSearches(updated);
    localStorage.setItem("recent-searches", JSON.stringify(updated));
    window.dispatchEvent(new Event("recent_searches_updated"));
  };

  // Keyboard navigation & suggestions list
  const trimmedQuery = query.trim().toLowerCase();
  const matchingRecent = recentSearches.filter((item) =>
    item.toLowerCase().includes(trimmedQuery)
  );
  const matchingTrending = TRENDING_KEYWORDS.filter((item) =>
    item.toLowerCase().includes(trimmedQuery)
  );
  const matchingSkills = POPULAR_SKILLS.filter((item) =>
    item.toLowerCase().includes(trimmedQuery)
  );

  const listItems = Array.from(
    new Set([
      ...(query.trim() ? [query.trim()] : []),
      ...matchingRecent,
      ...matchingTrending,
      ...matchingSkills,
      ...recentSearches,
      ...TRENDING_KEYWORDS,
    ])
  ).slice(0, 8);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % listItems.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + listItems.length) % listItems.length);
      } else if (e.key === "Enter") {
        if (activeIndex >= 0 && activeIndex < listItems.length) {
          e.preventDefault();
          const selected = listItems[activeIndex];
          saveSearch(selected);
          onSelectSuggestion(selected);
          onClose();
        }
      } else if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeIndex, listItems]);

  useEffect(() => {
    const clickHandler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", clickHandler);
    return () => document.removeEventListener("mousedown", clickHandler);
  }, [onClose]);

  if (!isOpen) return null;

  const highlightMatch = (text: string, highlight: string) => {
    if (!highlight) return <span className="truncate">{text}</span>;
    const parts = text.split(new RegExp(`(${highlight})`, "gi"));
    return (
      <span className="truncate">
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <span key={i} className="text-blue-600 dark:text-blue-400 font-extrabold">{part}</span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  return (
    <div
      ref={containerRef}
      className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-2xl shadow-xl z-50 overflow-hidden font-plus-jakarta animate-fadeIn"
    >
      <div className="p-4 max-h-[380px] overflow-y-auto overflow-x-hidden space-y-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {query ? (
          // Search results state
          <div className="space-y-1">
            <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-550 px-2.5 pb-1">
              Suggestions
            </h5>
            {listItems.length > 0 ? (
              listItems.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    saveSearch(item);
                    onSelectSuggestion(item);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl text-[13px] font-bold transition-colors ${
                    activeIndex === idx
                      ? "bg-blue-50/50 dark:bg-zinc-900 text-blue-600 dark:text-blue-400"
                      : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2 truncate">
                    <Search className="w-3.5 h-3.5 text-slate-450 shrink-0" />
                    {highlightMatch(item, query)}
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))
            ) : (
              <div className="py-6 text-center text-slate-450 dark:text-zinc-550 text-xs font-semibold">
                No matching suggestions found
              </div>
            )}
          </div>
        ) : (
          // Initial state: Recent, Trending, Categories
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recentSearches.length > 0 && (
              <div className="space-y-1">
                <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-550 px-2 pb-1">
                  Recent Searches
                </h5>
                {recentSearches.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      saveSearch(item);
                      onSelectSuggestion(item);
                      onClose();
                    }}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-bold cursor-pointer group transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/40 text-slate-700 dark:text-zinc-300`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2 truncate">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                    <button
                      onClick={(e) => removeRecent(e, item)}
                      className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-550 px-2 pb-1">
                Trending Keywords
              </h5>
              {TRENDING_KEYWORDS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    saveSearch(item);
                    onSelectSuggestion(item);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-xl text-[13px] font-bold text-slate-750 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900/40 transition-colors"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-blue-500 shrink-0 animate-pulse" />
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
