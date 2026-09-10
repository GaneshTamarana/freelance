"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import ClientEditView from "./ClientEditView";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";

export default function ClientProfileEditPage() {
  const router = useRouter();

  // Fetch the logged-in user profile details
  const { data: rawUserData, isLoading: isUserLoading } = useQuery({
    queryKey: ["user-profile"],
    queryFn: () => freelanceApi.getUserProfile().catch(() => null),
  });

  const { data: clientProfileData, isLoading: isClientLoading } = useQuery({
    queryKey: ["client-profile-me"],
    queryFn: () => freelanceApi.getMyClientProfile().catch(() => null),
  });

  if (isUserLoading || isClientLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12">
        <MarketplaceHeader />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 sm:pt-24 space-y-6 animate-pulse">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xs space-y-6">
            <div className="h-7 w-48 bg-slate-200 rounded-lg" />
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-slate-200" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-36 bg-slate-200 rounded" />
                <div className="h-9 w-28 bg-slate-100 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="h-11 bg-slate-100 rounded-xl" />
              <div className="h-11 bg-slate-100 rounded-xl" />
              <div className="h-11 bg-slate-100 rounded-xl" />
              <div className="h-11 bg-slate-100 rounded-xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Map user data into the clientEditView prop structure
  const clientEditData = {
    personal: {
      ...rawUserData,
      name: rawUserData ? `${rawUserData.firstName} ${rawUserData.lastName}` : "",
      bio: rawUserData?.bio || "",
      location: rawUserData?.location || "",
      phone: rawUserData?.phoneNumber || "",
      email: rawUserData?.email || "",
      privacySettings: rawUserData?.privacySettings || {}
    },
    clientProfile: clientProfileData?.clientProfile || {},
    buyerProfile: clientProfileData?.clientProfile || {}
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 animate-fadeIn">
      <MarketplaceHeader />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 pt-20 md:pt-24 pb-8">
        <ClientEditView profileData={clientEditData} />
      </div>
    </div>
  );
}
