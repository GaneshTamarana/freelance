/**
 * /settings — Legacy redirect shim (RSC)
 *
 * This page existed before client/seller settings were split.
 * It now immediately redirects to the appropriate workspace settings page.
 *
 * Role detection uses getServerSession() so we get the same two-tier
 * JWT → DB fallback that seller/layout.tsx and client/layout.tsx use,
 * avoiding the JWT-lag problem on newly-onboarded sellers.
 *
 * In-flight unsaved changes: /settings is now purely a redirect — no
 * form state is ever initialized here, so SaveChangesBar never fires
 * and there is nothing to lose on redirect.
 */

import { redirect } from "next/navigation";
import { getServerSession, type Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { freelanceApi } from "@/lib/freelance-api";

export default async function SettingsRedirectPage() {
    let session: Session | null = null;
    try {
        session = await getServerSession(authOptions);
    } catch (err) {
        console.error("[SettingsRedirectPage] Failed to resolve server session:", err);
    }

    if (!session) {
        // Unauthenticated — proxy.ts will catch this, but be explicit
        redirect("/login");
    }

    // Fast-path: check JWT roles first
    const jwtRoles: string[] = (session?.user as any)?.roles ?? [];
    const normalized = jwtRoles.map((r: string) => r.toLowerCase());
    let isSeller = normalized.includes("freelancer") || normalized.includes("seller");

    // DB escape hatch: if JWT shows no seller role, double-check in case
    // the token hasn't refreshed since a just-completed seller onboarding.
    if (!isSeller) {
        try {
            const dbRoles = await freelanceApi.getMyRoles();
            const dbNorm = (dbRoles ?? []).map((r: string) => r.toLowerCase());
            isSeller = dbNorm.includes("freelancer") || dbNorm.includes("seller");
        } catch {
            // If DB check fails, stay with JWT result
        }
    }

    redirect(isSeller ? "/seller/settings" : "/client/settings");
}
