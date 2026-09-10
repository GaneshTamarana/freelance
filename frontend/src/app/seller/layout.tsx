"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useOnboardingStatus } from "@/hooks/freelance/useSellerProfile";
import { freelanceApi } from "@/lib/freelance-api";
import { getSkeletonForRoute } from "@/components/skeletons/PageSkeletonVariants";
import SellerWorkspaceHeader from "./components/layout/SellerWorkspaceHeader";
import SharedFooter from "@/app/_shared/SharedFooter";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { data: session, status: sessionStatus, update: updateSession } = useSession();
    const { data: onboardingData, isLoading: onboardingLoading } = useOnboardingStatus();
    const [authorized, setAuthorized] = useState(false);
    const isOnboardingPage = pathname?.startsWith("/seller/onboarding");

    useEffect(() => {
        if (sessionStatus === "loading" || onboardingLoading) return;

        async function checkAccess() {
            // 1. Check if user is logged in
            if (sessionStatus === "unauthenticated" || !session) {
                router.replace("/login"); // replace — auth redirects must not pollute history
                return;
            }

            // 2. Check if user has FREELANCER/SELLER role
            const roles: string[] = (session.user as any)?.roles || [];
            const isFreelancer = roles.some((r: string) => r.toLowerCase() === "freelancer");
            const hasClient = roles.some((r: string) => r.toLowerCase() === "client");

            if (!isFreelancer) {
                try {
                    const dbRoles = await freelanceApi.getMyRoles();
                    const hasInDb = Array.isArray(dbRoles) && dbRoles.some((r: string) => ["freelancer", "seller"].includes(r.toLowerCase()));
                    if (hasInDb) {
                        await updateSession({ user: { ...(session.user ?? {}), roles: dbRoles } });
                        setAuthorized(true);
                        return;
                    }
                } catch {
                    // DB check failed — safe default is to redirect
                }
                if (!hasClient) {
                    router.replace("/onboarding");
                } else {
                    router.replace("/onboarding/freelancer");
                }
                return;
            }

            // 3. Allow authorized access if profile complete, marketplace activated, or has freelancer role
            setAuthorized(true);
        }

        checkAccess();
    }, [session, sessionStatus, onboardingData, onboardingLoading, pathname, router, updateSession]);

    const isNoHeaderPage = pathname?.startsWith("/seller/create-gig") || pathname?.startsWith("/seller/edit-gig");
    const isNoFooterPage = pathname?.startsWith("/seller/create-gig") || 
                           pathname?.startsWith("/seller/edit-gig") || 
                           pathname?.startsWith("/seller/analytics") || 
                           pathname?.startsWith("/seller/messages") ||
                           pathname?.startsWith("/client/messages") ||
                           pathname?.startsWith("/seller/settings");

    // Render route-aware skeleton during authorization check to prevent layout shift and footer jumping
    if (!authorized && !isOnboardingPage) {
        return (
            <>
                {!isNoHeaderPage && <SellerWorkspaceHeader />}
                <div className={`flex-1 w-full flex flex-col ${isNoHeaderPage ? 'pt-0' : 'pt-16'}`}>
                    {getSkeletonForRoute(pathname || "", searchParams)}
                </div>
                {!isNoFooterPage && <SharedFooter />}
            </>
        );
    }

    if (!isOnboardingPage) {
        return (
            <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-zinc-950">
                {!isNoHeaderPage && <SellerWorkspaceHeader />}
                <main className="flex-1">
                    {children}
                </main>
                {!isNoFooterPage && <SharedFooter />}
            </div>
        );
    }

    return <>{children}</>;
}
