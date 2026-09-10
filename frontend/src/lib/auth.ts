import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import serverApiClient from "@/lib/server-api-client";

const formatFullName = (firstName?: string, lastName?: string) => {
    const f = (firstName || "").trim();
    const l = (lastName || "").trim();
    if (!l || l.toLowerCase() === "user") return f;
    return `${f} ${l}`.trim();
};

const providers: any[] = [
    CredentialsProvider({
        name: "Credentials",
        credentials: {
            email: { label: "Email", type: "email" },
            password: { label: "Password", type: "password" },
            remember: { label: "Remember Me", type: "text" },
            magicLinkToken: { label: "Magic Link Token", type: "text" },
        },
        async authorize(credentials) {
            const start = Date.now();
            const logDuration = (label: string) => {
                console.log(`[NextAuth Performance] authorize() - ${label} - Execution took ${Date.now() - start}ms`);
            };
            if (credentials?.magicLinkToken) {
                try {
                    const res = await serverApiClient.post("/auth/payment-redirect-exchange", {
                        token: credentials.magicLinkToken
                    });
                    
                    const responseData = res.data?.data || res.data;
                    
                    if (responseData && responseData.user) {
                        return {
                            id: responseData.user.id,
                            email: responseData.user.email,
                            name: formatFullName(responseData.user.firstName, responseData.user.lastName),
                            role: responseData.user.role,
                            roles: responseData.user.roles || [],
                            image: responseData.user.avatar,
                            accessToken: responseData.access_token,
                            remember: false,
                        };
                    }
                    return null;
                } catch (error: any) {
                    console.error("Magic link exchange error:", error?.response?.data || error.message);
                    throw new Error("Invalid or expired magic link token");
                }
            }

            if (!credentials?.email || !credentials?.password) {
                logDuration("missing email/pass");
                return null;
            }

            try {
                const res = await serverApiClient.post("/auth/login", {
                    email: credentials.email,
                    password: credentials.password,
                });

                const responseData = res.data?.data || res.data;

                if (responseData && responseData.requiresProfileSetup) {
                    return {
                        id: responseData.user.id,
                        email: responseData.user.email,
                        name: formatFullName(responseData.user.firstName, responseData.user.lastName),
                        role: responseData.user.role,
                        image: responseData.user.avatar,
                        requiresProfileSetup: true,
                        setupToken: responseData.setupToken,
                        phoneNumber: responseData.user.phoneNumber,
                        hasGoogleId: responseData.user.hasGoogleId,
                        remember: credentials.remember === "true",
                    };
                }

                if (responseData && responseData.user) {
                    return {
                        id: responseData.user.id,
                        email: responseData.user.email,
                        name: formatFullName(responseData.user.firstName, responseData.user.lastName),
                        firstName: responseData.user.firstName,
                        lastName: responseData.user.lastName,
                        role: responseData.user.role,
                        roles: responseData.user.roles || [],
                        image: responseData.user.avatar,
                        accessToken: responseData.access_token,
                        remember: credentials.remember === "true",
                    };
                }
                console.warn("[NextAuthDebug] No user found in responseData:", responseData);
                return null;
            } catch (error: any) {
                console.error("Auth error:", error?.response?.data || error.message);

                const isNetworkError =
                    error.code === 'ECONNREFUSED' ||
                    error.code === 'ENOTFOUND' ||
                    error.code === 'ETIMEDOUT' ||
                    error.message?.includes('fetch failed') ||
                    error.message?.includes('ECONNREFUSED');

                if (isNetworkError) {
                    throw new Error("Unable to connect to the server. Please try again in a moment.");
                }

                if (error.response?.status === 429) {
                    throw new Error("Too many login attempts. Please wait a minute and try again.");
                }

                if (error.response?.status === 401) {
                    throw new Error("Incorrect email or password. Please double-check and try again.");
                }

                if (error.response?.data?.message) {
                    throw new Error(error.response.data.message);
                }

                throw new Error("Login failed. Please verify your credentials.");
            }
        },
    }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push(
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        })
    );
}

export const authOptions: NextAuthOptions = {
    providers,
    cookies: {
        sessionToken: {
            name: process.env.NODE_ENV === 'production' ? '__Secure-next-auth.session-token' : 'next-auth.session-token',
            options: {
                httpOnly: true,
                sameSite: 'lax',
                path: '/',
                domain: process.env.NODE_ENV === 'production' ? '.eduprova.tech' : undefined,
                secure: process.env.NODE_ENV === 'production',
            }
        }
    },
    callbacks: {
        async signIn({ account }) {
            return true;
        },
        async jwt({ token, user, account, trigger, session }) {
            if (trigger === "update" && session) {
                if (session.user) {
                    if (session.user.image !== undefined) token.picture = session.user.image;
                    if ((session.user as any).avatar !== undefined) token.picture = (session.user as any).avatar;
                    if (session.user.name !== undefined) token.name = session.user.name;
                    if ((session.user as any).firstName !== undefined) (token as any).firstName = (session.user as any).firstName;
                    if ((session.user as any).lastName !== undefined) (token as any).lastName = (session.user as any).lastName;
                    if (session.user.role !== undefined) token.role = session.user.role;
                    if (session.user.roles !== undefined) token.roles = session.user.roles;
                }
                if (session.accessToken) {
                    token.accessToken = session.accessToken;
                    token.requiresProfileSetup = false;
                    token.setupToken = undefined;
                }
                return token;
            }

            if (account) {
                if (account.provider === 'google' && user) {
                    try {
                        const res = await serverApiClient.post("/auth/social-login", {
                            email: user.email,
                            firstName: user.name?.split(" ")[0] || "",
                            lastName: user.name?.split(" ").slice(1).join(" ") || "",
                            googleId: user.id || account.providerAccountId,
                            avatar: user.image,
                        });

                        const responseData = res.data?.data || res.data;

                        if (responseData && responseData.requiresProfileSetup) {
                            token.id = responseData.user.id;
                            token.role = responseData.user.role;
                            token.requiresProfileSetup = true;
                            token.setupToken = responseData.setupToken;
                            token.phoneNumber = responseData.user.phoneNumber;
                            token.hasGoogleId = true;
                            (token as any).firstName = responseData.user?.firstName || user.name?.split(" ")[0] || "";
                            (token as any).lastName = responseData.user?.lastName || user.name?.split(" ").slice(1).join(" ") || "";
                        } else if (responseData && responseData.user) {
                            token.id = responseData.user.id;
                            token.role = responseData.user.role;
                            token.roles = responseData.user.roles || [];
                            token.accessToken = responseData.access_token;
                            token.requiresProfileSetup = false;
                            token.hasGoogleId = true;
                            (token as any).firstName = responseData.user?.firstName || user.name?.split(" ")[0] || "";
                            (token as any).lastName = responseData.user?.lastName || user.name?.split(" ").slice(1).join(" ") || "";
                        }
                    } catch (error: any) {
                        console.error("Error during social login sync in JWT context:", error);
                    }
                } else if (account.provider === 'credentials' && user) {
                    token.id = user.id;
                    token.role = (user as any).role;
                    token.roles = (user as any).roles || [];
                    token.accessToken = (user as any).accessToken;
                    token.requiresProfileSetup = (user as any).requiresProfileSetup || false;
                    token.setupToken = (user as any).setupToken;
                    token.phoneNumber = (user as any).phoneNumber;
                    token.hasGoogleId = (user as any).hasGoogleId || false;
                    token.remember = (user as any).remember;
                    token.picture = user.image;
                    (token as any).firstName = (user as any).firstName || "";
                    (token as any).lastName = (user as any).lastName || "";
                }

                if (!token.name && user?.name) token.name = user.name;
                if (!token.picture && user?.image) token.picture = user.image;

                if (token.remember) {
                    token.exp = Math.floor(Date.now() / 1000) + 15 * 24 * 60 * 60;
                }
            }

            return token;
        },
        async session({ session, token }) {
            if (token) {
                session.user.id = token.id as string;
                session.user.role = token.role as string;
                
                const tokenRoles = [...((token.roles as string[]) || [])];
                if (token.role && !tokenRoles.map(r => r.toUpperCase()).includes(token.role.toUpperCase())) {
                    tokenRoles.push(token.role);
                }
                (session.user as any).roles = tokenRoles;

                (session as any).accessToken = token.accessToken;
                (session as any).requiresProfileSetup = token.requiresProfileSetup || false;
                (session as any).setupToken = token.setupToken;
                (session as any).phoneNumber = token.phoneNumber;
                (session as any).hasGoogleId = token.hasGoogleId;

                if (token.picture) {
                    session.user.image = token.picture as string;
                    (session.user as any).avatar = token.picture as string;
                }
                if (token.name) session.user.name = token.name as string;
                (session.user as any).firstName = (token as any).firstName || token.name?.split(' ')[0] || '';
                (session.user as any).lastName = (token as any).lastName || token.name?.split(' ').slice(1).join(' ') || '';
                if (!session.user.name && ((session.user as any).firstName || (session.user as any).lastName)) {
                    session.user.name = `${(session.user as any).firstName || ''} ${(session.user as any).lastName || ''}`.trim();
                }
            }
            return session;
        },
        async redirect({ url, baseUrl }) {
            if (url.startsWith("/")) return `${baseUrl}${url}`;
            
            try {
                const urlObj = new URL(url);
                const baseUrlObj = new URL(baseUrl);
                
                if (urlObj.origin === baseUrlObj.origin) return url;
                
                const isLocalHost = 
                    urlObj.hostname === 'localhost' || 
                    urlObj.hostname === '127.0.0.1' || 
                    /^192\.168\.\d+\.\d+$/.test(urlObj.hostname) ||
                    /^10\.\d+\.\d+\.\d+$/.test(urlObj.hostname) ||
                    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(urlObj.hostname);
                
                const isSamePort = urlObj.port === baseUrlObj.port;
                
                if (isLocalHost && isSamePort) {
                    return url;
                }
            } catch (e) {
                // Ignore parsing errors
            }

            return baseUrl;
        },
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    session: {
        strategy: "jwt",
        maxAge: 15 * 24 * 60 * 60,
    },
    secret: process.env.NEXTAUTH_SECRET!,
    debug: process.env.NODE_ENV === "development",
};
