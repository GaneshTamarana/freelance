"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SellerOnboardingRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace("/onboarding/freelancer");
    }, [router]);

    return (
        <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#090A0F] flex items-center justify-center font-plus-jakarta text-xs text-slate-400">
            Redirecting to freelancer onboarding...
        </div>
    );
}
