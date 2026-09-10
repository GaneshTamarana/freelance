"use client";

import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";

interface SellerSearchBarProps {
    value?: string;
    onSearch?: (q: string) => void;
    placeholder?: string;
}

const SEARCH_PHRASES = [
    "Search 'React & Next.js projects'...",
    "Search 'UI/UX Mobile App Design'...",
    "Search 'Python & AI Development'...",
    "Search 'Full Stack Web Applications'...",
    "Search 'Figma Dashboard Redesign'...",
    "Search 'Logo & Brand Identity'...",
    "Search projects, skills or client names..."
];

export default function SellerSearchBar({
    value = "",
    onSearch,
    placeholder
}: SellerSearchBarProps) {
    const [query, setQuery] = useState(value);
    const [phraseIndex, setPhraseIndex] = useState(0);
    const [displayText, setDisplayText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        setQuery(value);
    }, [value]);

    // Typewriter effect for placeholder
    useEffect(() => {
        if (query.length > 0) return;

        const currentPhrase = placeholder || SEARCH_PHRASES[phraseIndex];
        let timer: NodeJS.Timeout;

        if (!isDeleting) {
            if (displayText.length < currentPhrase.length) {
                timer = setTimeout(() => {
                    setDisplayText(currentPhrase.slice(0, displayText.length + 1));
                }, 65);
            } else {
                timer = setTimeout(() => {
                    setIsDeleting(true);
                }, 2200);
            }
        } else {
            if (displayText.length > 0) {
                timer = setTimeout(() => {
                    setDisplayText(currentPhrase.slice(0, displayText.length - 1));
                }, 35);
            } else {
                setIsDeleting(false);
                setPhraseIndex((prev) => (prev + 1) % SEARCH_PHRASES.length);
                timer = setTimeout(() => {}, 300);
            }
        }

        return () => clearTimeout(timer);
    }, [displayText, isDeleting, phraseIndex, query, placeholder]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSearch?.(query);
    };

    return (
        <form onSubmit={handleSubmit} className="hidden md:flex flex-1 w-full relative mx-2">
            {/* Soft Ambient Background Glow */}
            <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-500 opacity-5 blur-[2px] pointer-events-none" />

            {/* Soft Subtle Gradient Border Container */}
            <div className="relative w-full p-[1px] rounded-full bg-gradient-to-r from-indigo-200/90 via-purple-200/90 to-indigo-200/90 dark:from-indigo-900/30 dark:via-purple-900/30 dark:to-indigo-900/30 shadow-2xs">
                
                {/* Inner Input Field + Right Gradient Search Button */}
                <div className="flex items-center w-full bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md rounded-full h-8.5 overflow-hidden pl-4">
                    <input
                        type="text"
                        placeholder={displayText || "Search projects, skills..."}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full h-full pr-2 bg-transparent border-none outline-none text-slate-900 dark:text-zinc-100 text-xs sm:text-[13px] font-medium placeholder:text-slate-400/80 transition-all"
                    />
                    <button
                        type="submit"
                        className="h-full px-4 flex items-center justify-center rounded-r-full bg-gradient-to-r from-[#EBF2FF] via-[#EEF2FF] to-[#F5EBFF] dark:from-blue-950/60 dark:to-purple-950/60 border-l border-blue-100/60 dark:border-blue-900/40 text-blue-600 dark:text-blue-400 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                        title="Search"
                    >
                        <Search className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    </button>
                </div>
            </div>
        </form>
    );
}
