import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export default async function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;
    // Foolproof bypass: root route (/) must never be intercepted or redirected by the middleware.
    if (pathname === "/") {
        return NextResponse.next();
    }

    // Bypass middleware checks for static files (images, icons, vectors, media)
    const isStaticAsset = /\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|woff|woff2|ttf|mp4|json)$/i.test(pathname);
    if (isStaticAsset) {
        return NextResponse.next();
    }

    const publicRoutes = [
        "/login",
        "/register",
        "/onboarding",
        "/forgot-password",
        "/reset-password",
        "/terms",
        "/privacy",
        "/cookies",
        "/escrow-agreement",
        "/support",
        "/category",
        "/browse-freelancers",
        "/browse-projects",
        "/service",
        "/services",
        "/freelance-landing"
    ];
    const guestOnlyRoutes = ["/login", "/register"];

    const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));
    const isGuestOnlyRoute = guestOnlyRoutes.some((route) => pathname.startsWith(route));

    // Never intercept auth error redirects (prevents ERR_TOO_MANY_REDIRECTS on /login?error=Configuration)
    if (isGuestOnlyRoute && req.nextUrl.searchParams.has("error")) {
        return NextResponse.next();
    }

    const secret = process.env.NEXTAUTH_SECRET;
    const isProduction = process.env.NODE_ENV === "production";
    const sessionCookieName = isProduction
        ? "__Secure-next-auth.session-token"
        : "next-auth.session-token";

    let token: any = null;
    if (secret) {
        try {
            token = await getToken({
                req: req as any,
                secret,
                cookieName: sessionCookieName,
                secureCookie: isProduction,
            });
        } catch (err) {
            console.error("[proxy] Failed to verify session token:", err);
        }
    } else if (!isPublicRoute) {
        console.error("[proxy] NEXTAUTH_SECRET is not configured.");
    }

    const isAuth = !!token;
    const requiresSetup = token?.requiresProfileSetup;

    // 1. Auth gate: if not authenticated and not on a public route, redirect to login
    if (!isAuth && !isPublicRoute) {
        const loginUrl = new URL("/login", req.url);
        loginUrl.searchParams.set("callbackUrl", req.url);
        return NextResponse.redirect(loginUrl);
    }

    // 2. Authenticated user hitting guest-only routes (/login or /register)
    if (isGuestOnlyRoute && isAuth && !requiresSetup) {
        const roles: string[] = (token?.roles as string[]) || [];
        const isSeller = token?.role === "SELLER" || roles.some((r) => ["freelancer", "seller"].includes(r.toLowerCase()));
        const targetWorkspace = isSeller ? "/seller/marketplace" : "/client/marketplace";
        return NextResponse.redirect(new URL(targetWorkspace, req.url));
    }

    if (isAuth) {
        const roles: string[] = (token?.roles as string[]) || [];
        const primaryRole = (token?.role as string) || (roles[0] || '').toUpperCase();
        const hasFreelancer = roles.some((r) => ["freelancer", "seller"].includes(r.toLowerCase()));

        const dashboardMap: Record<string, string> = {
            SUPER_ADMIN: '/dashboard/admin',
            ADMIN: '/dashboard/admin',
        };
        const workspaceHome = dashboardMap[primaryRole] || (hasFreelancer ? '/seller/marketplace' : '/');

        // 3. User requires profile setup
        if (requiresSetup && pathname !== "/setup-profile") {
            return NextResponse.redirect(new URL("/setup-profile", req.url));
        }

        // 4. User profile setup complete, but attempting to access /setup-profile
        if (!requiresSetup && pathname === "/setup-profile") {
            return NextResponse.redirect(new URL(workspaceHome, req.url));
        }

        // 5. Role-based route protection
        const hasClient = roles.some((r) => r.toLowerCase() === "client") || primaryRole === "CLIENT";

        if (pathname.startsWith("/client")) {
            if (!hasClient) {
                if (hasFreelancer) {
                    // Freelancer-only user visiting a client area → send to their own workspace.
                    // Dual-role users (hasClient = true) never reach this branch.
                    return NextResponse.redirect(new URL("/seller/marketplace", req.url));
                }
                // No freelancer role either → needs to pick a role first
                return NextResponse.redirect(new URL("/onboarding", req.url));
            }
        }

        if (pathname.startsWith("/seller")) {
            if (!hasFreelancer) {
                if (hasClient) {
                    // Client-only user visiting seller area → send to their own workspace
                    return NextResponse.redirect(new URL("/client/marketplace", req.url));
                }
                // No roles at all → must pick a role
                return NextResponse.redirect(new URL("/onboarding", req.url));
            }
        }

        // 6. Redirect legacy /dashboard or /dashboard/ — next.config.ts redirects() handles this
        // but keep a middleware safety net for direct hits
        if (pathname === "/dashboard" || pathname === "/dashboard/") {
            return NextResponse.redirect(new URL(workspaceHome, req.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/profile/:path*",
        "/seller/:path*",
        "/client/:path*",
        "/settings",        // Legacy redirect → /seller/settings or /client/settings
        "/workroom/:path*",
        "/notifications/:path*",
        "/hire",
        "/setup-profile",
        "/onboarding/:path*",
        "/login",
        "/register",
    ],
};
