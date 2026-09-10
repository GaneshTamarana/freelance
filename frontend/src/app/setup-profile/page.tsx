'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import ProfileSetupScreen from '@/components/auth/ProfileSetupScreen';

/**
 * Dedicated profile setup page for new Google OAuth users.
 * Replaces the fragile /login?setup=google flow which relied on useSearchParams()
 * inside a Suspense boundary — unreliable during React hydration.
 */
export default function SetupProfilePage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (status === 'loading') return;

        if (status === 'unauthenticated') {
            // No session at all — send to login
            router.replace('/login');
            return;
        }

        if (status === 'authenticated') {
            const requiresSetup = (session as any)?.requiresProfileSetup;

            if (!requiresSetup) {
                // Already fully set up — send to dashboard
                const roles: string[] = (session?.user as any)?.roles || [];
                const isSeller = roles.some((r: string) => ['freelancer', 'seller'].includes(r.toLowerCase()));
                const isClient = roles.some((r: string) => ['client', 'buyer'].includes(r.toLowerCase()));

                if (isSeller) {
                    router.replace('/seller/dashboard');
                } else if (isClient) {
                    router.replace('/client/dashboard');
                } else {
                    router.replace('/');
                }
                return;
            }

            // requiresSetup = true → show the form
            setReady(true);
        }
    }, [session, status, router]);

    if (!ready) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-white">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-gray-500 font-medium">Loading your profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 p-6">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
                <ProfileSetupScreen isVisible={true} />
            </div>
        </div>
    );
}
