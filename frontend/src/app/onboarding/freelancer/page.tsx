"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useOnboardingStatus } from "@/hooks/freelance/useSellerProfile";
import FreelancerRegistrationForm from "./components/FreelancerRegistrationForm";

export default function FreelancerRegistrationPage() {
  const { status } = useSession();
  const router = useRouter();

  // `useOnboardingStatus` is already called by SellerLayout — React Query deduplicates
  // the network request, so this adds zero extra API calls.
  const { data: onboardingData, isLoading: onboardingLoading } = useOnboardingStatus();

  // Wait until both session and onboarding status are settled before deciding.
  const isLoading = status === "loading" || onboardingLoading;

  // Only redirect when the seller profile is ACTUALLY complete.
  // The previous guard checked `hasFreelancer` from the JWT alone — this caused a
  // redirect loop: SellerLayout bounced the user here because profileComplete = false,
  // then this page immediately sent them back to /seller/marketplace.
  // Now the condition mirrors SellerLayout exactly: role + profileComplete.
  const isProfileComplete = !!onboardingData?.onboarding?.profileComplete;

  if (!isLoading && isProfileComplete) {
    // Genuine completion — exit the onboarding flow.
    router.replace("/seller/marketplace");
    return null;
  }

  // Show nothing while loading; otherwise render the form.
  // - Unauthenticated users: form is rendered (they'll be blocked at the proxy)
  // - hasFreelancer + profileComplete = false: form renders so they can finish
  // - profileComplete = true: handled above (redirect)
  if (isLoading) return null;

  return <FreelancerRegistrationForm />;
}
