"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

interface NavItem {
    id: string;
    label: string;
    href: string;
    badgeCount?: number;
}

const NAV_ITEMS: NavItem[] = [
    { id: "marketplace", label: "Marketplace", href: "/seller/marketplace" },
    { id: "gigs", label: "My Gigs", href: "/seller/gigs" },
    { id: "orders", label: "Orders", href: "/seller/orders" },
    { id: "analytics", label: "Analytics", href: "/seller/analytics" }
];

export default function SellerNavigation() {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Determine which nav item is active based on path and view search parameter
    const getActiveTab = () => {
        if (pathname.startsWith("/seller/gigs")) return "gigs";
        if (pathname.startsWith("/seller/orders")) return "orders";
        if (pathname.startsWith("/seller/analytics")) return "analytics";
        if (pathname.startsWith("/seller/marketplace")) return "marketplace";
        if (pathname.startsWith("/seller/messages")) return "messages";
        return "";
    };

    const activeTab = getActiveTab();

    return (
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 h-full text-xs sm:text-sm">
            {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                    <Link
                        key={item.id}
                        href={item.href}
                        className={`relative h-full flex items-center px-0.5 tracking-normal transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 ${
                            isActive
                                ? "text-indigo-600 dark:text-indigo-400 font-bold"
                                : "text-slate-600 dark:text-zinc-300 font-medium"
                        }`}
                    >
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}
