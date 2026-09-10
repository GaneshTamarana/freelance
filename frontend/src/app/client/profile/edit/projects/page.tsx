"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LegacyProjectEditRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const paramsStr = searchParams.toString();
    const targetUrl = paramsStr ? `/client/projects/edit?${paramsStr}` : `/client/projects/edit`;
    router.replace(targetUrl);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 font-plus-jakarta">
      <div className="flex items-center gap-3 text-slate-600 dark:text-zinc-400 font-semibold text-sm">
        <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span>Redirecting to project editor...</span>
      </div>
    </div>
  );
}
