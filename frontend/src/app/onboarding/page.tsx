"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import RoleSelection from "./components/RoleSelection";
import ClientRegistrationPage from "./client/page";
import FreelancerRegistrationPage from "./freelancer/page";

export default function OnboardingPage() {
  const searchParams = useSearchParams();
  const role = searchParams?.get("role");

  if (role === "client") {
    return <ClientRegistrationPage />;
  }

  if (role === "freelancer") {
    return <FreelancerRegistrationPage />;
  }

  return <RoleSelection />;
}
