import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const BACKEND_URL = (process.env.BACKEND_URL || "http://127.0.0.1:4000").replace(/\/$/, "");

/**
 * GET /api/user/sync-roles
 *
 * Fetches the user's current roles AND seller onboarding status from the backend DB.
 *
 * Key invariants (derived from backend source):
 *
 * CLIENT role:
 *   - Granted by `users.service.completeClientOnboarding()` when companyName is provided.
 *   - Having CLIENT role in DB IS the proof of completed client onboarding.
 *   - The `clientProfile.onboarding.profileComplete` field is NEVER set by the onboarding
 *     flow — so `GET /freelance/clients/me/onboarding` always returns false and is useless here.
 *   → `clientOnboardingComplete = hasClientRole`
 *
 * FREELANCER role:
 *   - Granted by `seller-profiles.service.update()` only when `isProfileComplete()` is true
 *     AND it simultaneously sets `sellerProfile.onboarding.profileComplete = true`.
 *   - So FREELANCER role + seller onboarding endpoint check are both valid proofs.
 *   - We check the seller onboarding endpoint to be extra safe (role could be granted
 *     by admin without onboarding, or profile could be incomplete but role was manually set).
 *   → `sellerOnboardingComplete = sellerProfile.onboarding.profileComplete`
 *   → `isVerifiedSeller = hasFreelancerRole && sellerOnboardingComplete`
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !(session as any).accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accessToken = (session as any).accessToken as string;
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };

    // Fetch roles + seller onboarding + user profile in parallel
    const [rolesRes, sellerOnboardingRes, userProfileRes] = await Promise.all([
      fetch(`${BACKEND_URL}/api/users/me/roles`, { headers, cache: "no-store" }),
      fetch(`${BACKEND_URL}/api/freelance/sellers/me/onboarding`, { headers, cache: "no-store" }),
      fetch(`${BACKEND_URL}/api/users/profile`, { headers, cache: "no-store" }).catch(() => null),
    ]);

    if (!rolesRes.ok) {
      return NextResponse.json({ error: "Failed to fetch roles" }, { status: rolesRes.status });
    }

    let freshAvatar: string | null = null;
    let freshFirstName: string | null = null;
    let freshLastName: string | null = null;
    let freshName: string | null = null;

    if (userProfileRes && userProfileRes.ok) {
      try {
        const userProfileRaw = await userProfileRes.json();
        const userDoc = userProfileRaw?.data || userProfileRaw;
        freshAvatar = userDoc?.avatar || userDoc?.employerData?.companyLogo || null;
        freshFirstName = userDoc?.firstName || null;
        freshLastName = userDoc?.lastName || null;
        freshName = userDoc?.name || (freshFirstName || freshLastName ? `${freshFirstName || ''} ${freshLastName || ''}`.trim() : null);
      } catch (e) {
        // Non-fatal, continue with roles
      }
    }

    const rolesRaw = await rolesRes.json();

    // Normalize: backend may return { success, data: [] } or a plain array
    const allRoles: string[] = Array.isArray(rolesRaw)
      ? rolesRaw
      : Array.isArray(rolesRaw?.data)
        ? rolesRaw.data
        : typeof rolesRaw === "string"
          ? [rolesRaw]
          : [];

    // Surface only the freelance-relevant roles (CLIENT, FREELANCER/SELLER) — filter out USER etc.
    const freelanceRoles = allRoles.filter((r: string) =>
      ["freelancer", "seller", "client"].includes(r.toLowerCase())
    );

    // hasFreelancerRole: ONLY true for FREELANCER or SELLER role — CLIENT alone is NOT enough
    const hasFreelancerRole = allRoles.some((r: string) =>
      ["freelancer", "seller"].includes(r.toLowerCase())
    );

    // hasClientRole: true only when CLIENT role is in DB
    const hasClientRole = allRoles.some((r: string) =>
      r.toLowerCase() === "client"
    );

    // --- Seller onboarding ---
    // Read sellerProfile.onboarding.profileComplete from the seller onboarding endpoint.
    // This field IS set by seller-profiles.service.update() when isProfileComplete() is true.
    let sellerOnboardingComplete = false;
    let sellerOnboardingRaw: any = null;
    if (sellerOnboardingRes.ok) {
      sellerOnboardingRaw = await sellerOnboardingRes.json();
      const d = sellerOnboardingRaw?.data || sellerOnboardingRaw;
      sellerOnboardingComplete = !!(d?.onboarding?.profileComplete || d?.profileComplete);
    }

    // --- Client onboarding ---
    // The CLIENT role itself is granted atomically when client onboarding completes.
    // The clientProfile.onboarding.profileComplete field is NEVER set in the codebase.
    // Therefore: clientOnboardingComplete === hasClientRole (role IS the proof).
    const clientOnboardingComplete = hasClientRole;

    // isVerifiedSeller: user has FREELANCER role AND completed seller profile (not just started)
    const isVerifiedSeller = hasFreelancerRole && sellerOnboardingComplete;

    // isVerifiedClient: user has CLIENT role (which is proof of completing client onboarding)
    const isVerifiedClient = hasClientRole;

    console.log("[sync-roles DEBUG]", {
      allRoles,
      freelanceRoles,
      hasFreelancerRole,
      hasClientRole,
      sellerOnboardingResOk: sellerOnboardingRes.ok,
      sellerOnboardingComplete,
      clientOnboardingComplete,
      isVerifiedSeller,
      isVerifiedClient,
    });

    return NextResponse.json({
      roles: freelanceRoles,
      allRoles,
      hasFreelancerRole,
      hasClientRole,
      sellerOnboardingComplete,
      clientOnboardingComplete,
      // Legacy field kept for backwards compat
      onboardingComplete: sellerOnboardingComplete,
      isVerifiedSeller,
      isVerifiedClient,
      avatar: freshAvatar,
      name: freshName,
      firstName: freshFirstName,
      lastName: freshLastName,
    });
  } catch (err: any) {
    console.error("[sync-roles] Error:", err.message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
