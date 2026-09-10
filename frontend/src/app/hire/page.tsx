"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function HireRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const freelancerId = searchParams.get("freelancerId");
    if (freelancerId) {
      router.replace(`/profile/seller/${freelancerId}/hire`);
    } else {
      // No freelancerId param — fall back to marketplace home
      router.replace("/client/marketplace");
    }
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function HirePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <HireRedirect />
    </Suspense>
  );
}
