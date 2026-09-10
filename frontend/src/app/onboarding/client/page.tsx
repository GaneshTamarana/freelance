"use client";

import React, { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import ClientRegistrationForm from "./components/ClientRegistrationForm";

export default function ClientRegistrationPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const roles = (session?.user as any)?.roles ?? [];
  const hasClient = roles.some((r: string) => r.toLowerCase() === "client");

  useEffect(() => {
    if (status === "authenticated" && hasClient) {
      router.replace("/client/projects");
    }
  }, [status, hasClient, router]);

  if (status === "loading" || (status === "authenticated" && hasClient)) {
    return null;
  }

  return <ClientRegistrationForm />;
}
