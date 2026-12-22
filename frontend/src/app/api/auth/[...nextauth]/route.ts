import NextAuth from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { NextRequest } from "next/server";
import { decode } from "next-auth/jwt";

const nextAuthHandler = NextAuth(authOptions);

/**
 * Wraps the NextAuth handler to implement dynamic session cookie behaviour:
 *
 *  - remember = true  → keeps the 15-day Max-Age NextAuth sets (persistent cookie)
 *  - remember = false → strips Max-Age and Expires from the session cookie so the
 *                       browser treats it as a session cookie and discards it when
 *                       all browser windows are closed (no custom hooks required)
 */
async function handler(req: NextRequest, context: any) {
    const start = Date.now();
    const res = await nextAuthHandler(req, context);
    const duration = Date.now() - start;
    console.log(`[NextAuth API Route Log] ${req.method} request to ${req.nextUrl?.pathname || req.url} took ${duration}ms`);

    const setCookieHeader = res.headers.getSetCookie?.() ?? [];
    if (!setCookieHeader.length) return res;

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) return res;
    // Find the session token value from the Set-Cookie headers so we can decode it.
    // NextAuth uses __Secure-next-auth.session-token when NEXTAUTH_URL is HTTPS, and next-auth.session-token otherwise.
    let sessionTokenValue: string | null = null;
    let foundCookieName: string | null = null;
    for (const cookie of setCookieHeader) {
        const parts = cookie.split(";")[0].trim(); // name=value (no attributes)
        if (parts.startsWith("next-auth.session-token=")) {
            sessionTokenValue = parts.slice("next-auth.session-token=".length);
            foundCookieName = "next-auth.session-token";
            break;
        } else if (parts.startsWith("__Secure-next-auth.session-token=")) {
            sessionTokenValue = parts.slice("__Secure-next-auth.session-token=".length);
            foundCookieName = "__Secure-next-auth.session-token";
            break;
        }
    }

    // If we have a session token, decode it to read the remember flag
    if (sessionTokenValue && foundCookieName) {
        try {
            const token = await decode({ token: sessionTokenValue, secret });
            const remember = (token as any)?.remember === true;

            if (!remember) {
                // Convert persistent cookie → session cookie by removing Max-Age and Expires
                const patchedCookies = setCookieHeader.map((cookie: string) => {
                    if (!cookie.startsWith(`${foundCookieName}=`)) return cookie;
                    return cookie
                        .split(";")
                        .filter((part: string) => {
                            const trimmed = part.trim().toLowerCase();
                            return !trimmed.startsWith("max-age") && !trimmed.startsWith("expires");
                        })
                        .join(";");
                });

                const newRes = new Response(res.body, {
                    status: res.status,
                    statusText: res.statusText,
                    headers: res.headers,
                });

                // Replace all Set-Cookie headers with the patched ones
                newRes.headers.delete("set-cookie");
                for (const cookie of patchedCookies) {
                    newRes.headers.append("set-cookie", cookie);
                }

                return newRes;
            }
        } catch {
            // If decode fails, return the original response untouched
        }
    }

    return res;
}

export { handler as GET, handler as POST };
