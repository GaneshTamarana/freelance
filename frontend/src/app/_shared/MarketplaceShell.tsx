"use client";

import React, { useState, useEffect } from "react";
import { Github, Twitter, Linkedin, Facebook } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import MarketplaceHeader from "./MarketplaceHeader";
import SharedFooter from "./SharedFooter";
import SellerWorkspaceHeader from "../seller/components/layout/SellerWorkspaceHeader";

interface MarketplaceShellProps {
  children: React.ReactNode;
  showCategories?: boolean;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onBack?: () => void;
  title?: string;
  extraActions?: React.ReactNode;
  showSearch?: boolean;
}

const CATEGORY_MAP = [
  { name: "Programming & Tech", slug: "programming-tech" },
  { name: "Design", slug: "graphics-design" },
  { name: "AI Services", slug: "ai-services" },
  { name: "Writing", slug: "writing-translation" },
  { name: "Marketing", slug: "digital-marketing" },
  { name: "Business", slug: "business" },
  { name: "Finance", slug: "finance" },
  { name: "Video", slug: "video-animation" },
  { name: "Music", slug: "music-audio" },
  { name: "Consulting", slug: "consulting" },
];

export default function MarketplaceShell({
  children,
  showCategories = true,
  searchQuery = "",
  setSearchQuery,
  onSearchSubmit,
  onBack,
  title,
  extraActions,
  showSearch = true,
}: MarketplaceShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromParam = searchParams?.get("from");
  const viewParam = searchParams?.get("view");
  const modeParam = searchParams?.get("mode");

  const { data: session } = useSession();
  const userRoles: string[] = (session?.user as any)?.roles || [];
  const hasSellerRole = userRoles.some((r: string) => ["freelancer", "seller"].includes(r.toLowerCase()));

  const [isSellerSession, setIsSellerSession] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isSellerRef = document.referrer.includes("/seller");
      const isSellerStorage = localStorage.getItem("active_role") === "seller" || localStorage.getItem("freelance_mode") === "seller";
      if (isSellerRef || isSellerStorage) {
        setIsSellerSession(true);
      }
    }
  }, [pathname]);

  const isClientExplicitRoute = pathname?.startsWith("/client");

  const isSellerContext =
    !isClientExplicitRoute &&
    (pathname?.startsWith("/seller") ||
      fromParam === "seller" ||
      viewParam === "seller" ||
      modeParam === "seller");

  const isNoHeaderPage = pathname?.startsWith("/seller/gigs");
  const isNotificationsPage = pathname === "/notifications";
  const isNoFooterPage = pathname === "/client/projects" || 
                         pathname === "/client/payments" || 
                         pathname?.startsWith("/seller/messages") || 
                         pathname?.startsWith("/client/messages") ||
                         pathname?.startsWith("/seller/gigs") ||
                         pathname?.startsWith("/seller/settings");
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 font-plus-jakarta text-slate-800 dark:text-zinc-100 selection:bg-indigo-600 selection:text-white transition-colors duration-300 overflow-x-clip">

      {/* 1. Header (Sticky) */}
      {!isNoHeaderPage && (
        isSellerContext ? (
          <SellerWorkspaceHeader />
        ) : (
          <MarketplaceHeader
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onSearchSubmit={onSearchSubmit}
            onBack={onBack}
            title={title}
            extraActions={extraActions}
            showSearch={showSearch}
          />
        )
      )}

      {/* 2. Main content (Offset by sticky header) */}
      <main className={`flex-1 flex flex-col ${isNoHeaderPage ? 'pt-0' : 'pt-14 sm:pt-15 md:pt-16'}`}>
        <div className="flex-1 w-full relative">
          {children}
        </div>
      </main>

      {/* 4. Footer */}
      {!isNoFooterPage && <SharedFooter />}
    </div>
  );
}
