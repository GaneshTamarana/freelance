"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import { SidebarProvider } from "@/context/SidebarContext";

import SmoothScrollProvider from "@/providers/SmoothScrollProvider";
import { OfflineDetector } from "@/app/_shared/components/resilience/OfflineDetector";
import { SessionExpiredModal } from "@/app/_shared/components/feedback/SessionExpiredModal";
import CookieConsentBanner from "@/app/_shared/components/legal/CookieConsentBanner";

const MarketplaceShell = dynamic(
  () => import("@/app/_shared/MarketplaceShell"),
  { ssr: false }
);

export default function MarketplaceWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  // Define paths that should NOT be wrapped in MarketplaceShell
  const noShellPaths = [
    "/login",
    "/register",
    "/setup-profile",
    "/seller",
    "/profile",
    "/support",
    "/workroom",
    "/client/profile",
    "/client/messages",
    "/client/settings",
    "/freelance-landing",
    "/settings",
    "/onboarding",
    "/browse-freelancers",
    "/browse-projects",
    "/escrow-agreement",
    "/terms",
    "/privacy",
    "/cookies"
  ];
  const isNoShellPath = noShellPaths.some((path) => pathname === path || pathname?.startsWith(path + "/"));

  // Root page always renders the public landing page structure (not wrapped in the authenticated MarketplaceShell)
  const isRootPage = pathname === "/";

  // Determine if we should show categories sub-nav in the header (discovery pages)
  const showCategories = pathname === "/client/marketplace" || pathname === "/seller/marketplace" || pathname?.startsWith("/category");

  return (
    <SidebarProvider>
      <OfflineDetector />
      <SessionExpiredModal />
      <CookieConsentBanner />
      {isNoShellPath || isRootPage ? (
        <>{children}</>
      ) : (
        <SmoothScrollProvider>
          <MarketplaceShell showCategories={showCategories}>
            {children}
          </MarketplaceShell>
        </SmoothScrollProvider>
      )}
    </SidebarProvider>
  );
}
