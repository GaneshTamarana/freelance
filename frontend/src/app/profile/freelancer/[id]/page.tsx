"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function FreelancerProfileRedirect() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id;

    useEffect(() => {
        if (id) {
            router.replace(`/profile/seller/${id}`);
        }
    }, [id, router]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
            <div className="animate-pulse text-sm font-semibold text-slate-500 dark:text-zinc-400">
                Loading profile...
            </div>
        </div>
    );
}
