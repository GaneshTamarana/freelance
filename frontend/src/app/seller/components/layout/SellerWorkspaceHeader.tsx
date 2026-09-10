"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Plus, Mail } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import SellerSearchBar from "./SellerSearchBar";
import SellerNavigation from "./SellerNavigation";
import SellerProfileDropdown from "./SellerProfileDropdown";
import SellerWorkspaceMobileMenu from "./SellerWorkspaceMobileMenu";
import NotificationDrawer from "@/app/_shared/components/navigation/NotificationDrawer";
import { useNotifications } from "@/hooks/freelance/useNotifications";

interface SellerWorkspaceHeaderProps {
    isOnboarding?: boolean;
}

export default function SellerWorkspaceHeader({ isOnboarding = false }: SellerWorkspaceHeaderProps) {
    const router = useRouter();
    const [scrolled, setScrolled] = useState(false);

    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification
    } = useNotifications();
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 10);
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const handleSearch = (query: string) => {
        if (query.trim()) {
            router.push(`/seller/marketplace/search?q=${encodeURIComponent(query.trim())}`);
        } else {
            router.push(`/seller/marketplace/search`);
        }
    };

    return (
        <>
        <header
            className="fixed top-0 left-0 w-full z-50 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-slate-200/60 dark:border-zinc-800/80 transition-all duration-300 font-plus-jakarta"
        >
            <div className="max-w-[1440px] mx-auto px-2 sm:px-6 md:px-8 lg:px-10 h-14 sm:h-15 md:h-16 flex items-center justify-between gap-2 sm:gap-5">

                {/* Left: Mobile Menu, Branding & Search Bar */}
                <div className="flex items-center gap-1 sm:gap-3.5 flex-1 min-w-0 mr-2 sm:mr-4">
                    {/* Mobile Hamburger menu */}
                    {!isOnboarding && <SellerWorkspaceMobileMenu />}

                    <Link
                        href={isOnboarding ? "/" : "/seller/marketplace"}
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={() => {
                            const target = isOnboarding ? "/" : "/seller/marketplace";
                            if (window.location.pathname === target) {
                                window.scrollTo({ top: 0, behavior: "smooth" });
                            }
                        }}
                    >
                        <span className="text-lg sm:text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 leading-none">
                            EduProva
                        </span>
                        <span className="hidden sm:inline-flex items-center justify-center text-xs font-semibold tracking-normal text-slate-500 dark:text-zinc-400 px-2.5 py-0.5 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-100/70 dark:bg-zinc-900 leading-none my-auto">
                            Experts
                        </span>
                    </Link>
                    
                    {/* Search Bar BEFORE Marketplace options */}
                    {!isOnboarding && <SellerSearchBar onSearch={handleSearch} />}
                </div>

                {/* Right: Navigation Options & Actions */}
                <div className="flex items-center gap-2.5 sm:gap-3.5 md:gap-4 shrink-0">
                    {!isOnboarding && (
                        <>
                            <SellerNavigation />

                            {/* Vertical divider */}
                            <div className="hidden lg:block h-5 w-[1px] bg-slate-200 dark:bg-zinc-800 mx-0.5" />

                            {/* Create Gig Action */}
                            <button
                                onClick={() => router.push("/seller/create-gig")}
                                className="hidden sm:flex h-8 px-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-xs font-bold text-white rounded-md transition-all duration-300 shadow-md shadow-indigo-500/15 active:scale-95 items-center gap-1.5 shrink-0 cursor-pointer border-0"
                            >
                                <Plus size={14} strokeWidth={2.5} />
                                Gig
                            </button>

                            {/* Messages & Notifications Container */}
                            <div className="flex items-center gap-1 sm:gap-1.5">
                                <Link
                                    href="/seller/messages"
                                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100/80 dark:hover:bg-zinc-900 transition-all active:scale-95 relative flex items-center justify-center"
                                >
                                    <Mail className="w-4.5 h-4.5" />
                                </Link>

                                <button
                                    onClick={() => setIsNotificationsOpen(true)}
                                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100/80 dark:hover:bg-zinc-900 transition-all active:scale-95 relative cursor-pointer border-0 bg-transparent"
                                >
                                    <Bell className="w-4.5 h-4.5" />
                                    {unreadCount > 0 && (
                                        <span className="absolute top-1 right-1 w-2 h-2 bg-blue-600 rounded-full ring-2 ring-white dark:ring-zinc-950 animate-pulse" />
                                    )}
                                </button>
                            </div>
                        </>
                    )}

                    {/* Profile Dropdown */}
                    <div className="ml-0.5">
                        <SellerProfileDropdown />
                    </div>
                </div>
            </div>
        </header>

        <AnimatePresence>
            {isNotificationsOpen && (
                <NotificationDrawer
                    isOpen={isNotificationsOpen}
                    onClose={() => setIsNotificationsOpen(false)}
                    notifications={notifications}
                    unreadCount={unreadCount}
                    markAsRead={markAsRead}
                    markAllAsRead={markAllAsRead}
                    deleteNotification={deleteNotification}
                />
            )}
        </AnimatePresence>
    </>
);
}
