"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

/**
 * Returns `go(destination)` — if the user is logged in it navigates to
 * `destination`, otherwise it redirects to /login with a `callbackUrl`
 * so the user lands on the intended page after signing in.
 */
export function useAuthRedirect() {
    const { data: session, status } = useSession();
    const router = useRouter();

    const go = (destination: string) => {
        if (status === "loading") return;
        if (session) {
            router.push(destination);
        } else {
            router.push(`/login?callbackUrl=${encodeURIComponent(destination)}`);
        }
    };

    return { go, isLoggedIn: !!session, status };
}
