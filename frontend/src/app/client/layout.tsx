"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { freelanceApi } from "@/lib/freelance-api";
import { getSkeletonForRoute } from "@/components/skeletons/PageSkeletonVariants";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { data: session, status, update: updateSession } = useSession();
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        if (status === "loading") return;

        async function checkAccess() {
            if (status === "unauthenticated" || !session) {
                router.replace("/login"); // replace — auth redirects must not pollute history
                return;
            }

            const roles: string[] = (session.user as any)?.roles ?? [];
            const hasClientRole = roles.some((r: string) => r.toLowerCase() === "client");
            const hasFreelancerRole = roles.some((r: string) => ["freelancer", "seller"].includes(r.toLowerCase()));

            if (hasClientRole) {
                setAuthorized(true);
                return;
            }

            // DB escape hatch: JWT may be transiently stale.
            // Check DB truth before redirecting a legitimate user.
            try {
                const dbRoles = await freelanceApi.getMyRoles();
                const hasClientInDb = Array.isArray(dbRoles) && dbRoles.some((r: string) => r.toLowerCase() === "client");

                if (hasClientInDb) {
                    // DB has the role — sync JWT silently, then let them through
                    await updateSession({ user: { ...(session.user ?? {}), roles: dbRoles } });
                    setAuthorized(true);
                    return;
                }
            } catch {
                // DB check failed — safe default is to redirect
            }

            if (hasFreelancerRole) {
                // Freelancer-only user visiting client area -> send to their seller workspace
                router.replace("/seller/marketplace");
            } else {
                router.replace("/onboarding");
            }
        }

        checkAccess();
    }, [session, status, router, updateSession]);

    // Render route-aware skeleton during authorization check to prevent layout shift and footer jumping
    if (!authorized) {
        return getSkeletonForRoute(pathname || "", searchParams);
    }

    return <>{children}</>;
}
