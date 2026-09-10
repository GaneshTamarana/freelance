"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Plus, Search, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

interface NavItem {
    id: string;
    label: string;
    href: string;
}

const NAV_ITEMS: NavItem[] = [
    { id: "marketplace", label: "Marketplace", href: "/seller/marketplace" },
    { id: "gigs", label: "My Gigs", href: "/seller/gigs" },
    { id: "orders", label: "Orders", href: "/seller/orders" },
    { id: "analytics", label: "Analytics", href: "/seller/analytics" }
];

export default function SellerWorkspaceMobileMenu() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const getActiveTab = () => {
        if (pathname.startsWith("/seller/gigs")) return "gigs";
        if (pathname.startsWith("/seller/orders")) return "orders";
        if (pathname.startsWith("/seller/analytics")) return "analytics";
        if (pathname.startsWith("/seller/marketplace")) return "marketplace";
        return "";
    };

    const activeTab = getActiveTab();

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            setIsOpen(false);
            router.push(`/seller/marketplace?q=${encodeURIComponent(searchQuery)}`);
        }
    };

    return (
        <div className="lg:hidden font-plus-jakarta">
            {/* Hamburger Button */}
            <button
                onClick={() => setIsOpen(true)}
                className="p-2 -ml-2 rounded-xl text-slate-700 hover:bg-slate-100 active:scale-95 transition-all flex items-center justify-center w-11 h-11"
                aria-label="Menu"
            >
                <Menu size={24} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Overlay */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.4 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 bg-black z-40"
                        />

                        {/* Sliding Panel */}
                        <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-white border-r border-slate-100 z-50 flex flex-col p-6 shadow-2xl"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between mb-8">
                                <span className="text-sm font-bold text-slate-800 tracking-tight">Seller Navigation</span>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 rounded-full hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Mobile Search Bar */}
                            <form onSubmit={handleSearchSubmit} className="relative mb-6">
                                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search projects..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full h-9.5 bg-slate-50 border border-slate-100 rounded-xl pl-9.5 pr-4 text-xs font-medium outline-none focus:bg-white focus:border-indigo-500 transition-all"
                                />
                            </form>

                            {/* Nav Items List */}
                            <div className="flex flex-col gap-1.5 mb-8">
                                {NAV_ITEMS.map((item) => {
                                    const isActive = activeTab === item.id;
                                    return (
                                        <Link
                                            key={item.id}
                                            href={item.href}
                                            onClick={() => setIsOpen(false)}
                                            className={`px-4.5 py-3 rounded-xl text-xs font-semibold tracking-tight transition-all ${isActive
                                                    ? "bg-indigo-50 text-indigo-600"
                                                    : "text-slate-600 hover:bg-slate-50"
                                                }`}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Create Gig Button */}
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    router.push("/seller/create-gig");
                                }}
                                className="w-full h-10 bg-indigo-600 text-white rounded-xl text-[10.5px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/10 hover:bg-indigo-700 transition-all active:scale-95 mb-auto"
                            >
                                <Plus size={14} strokeWidth={2.5} />
                                Gig
                            </button>

                            {/* Footer Log Out */}
                            <div className="border-t border-slate-50 pt-4">
                                <button
                                    onClick={() => signOut({ callbackUrl: "/login" })}
                                    className="w-full px-4 py-2.5 rounded-xl hover:bg-rose-50 hover:text-rose-600 text-xs font-semibold text-slate-500 flex items-center gap-2.5 transition-colors"
                                >
                                    <LogOut size={15} />
                                    Log Out
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
