"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function ClientRootRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams?.toString();
    const queryString = query ? `?${query}` : "";
    router.replace(`/client/profile${queryString}`);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 animate-pulse">
      <div className="max-w-[1440px] w-full mx-auto px-4 pt-20">
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-xs h-64" />
      </div>
    </div>
  );
}
