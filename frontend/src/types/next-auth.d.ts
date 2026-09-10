import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            role: string;
            roles?: string[];
            username?: string;
        } & DefaultSession["user"];
        accessToken?: string;
        requiresProfileSetup?: boolean;
        setupToken?: string;
        phoneNumber?: string | null;
        hasGoogleId?: boolean;
    }

    interface User {
        id: string;
        role: string;
        roles?: string[];
        username?: string;
        requiresProfileSetup?: boolean;
        setupToken?: string;
        phoneNumber?: string | null;
        hasGoogleId?: boolean;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string;
        role: string;
        roles?: string[];
        username?: string;
        accessToken?: string;
        requiresProfileSetup?: boolean;
        setupToken?: string;
        phoneNumber?: string | null;
        hasGoogleId?: boolean;
    }
}
