"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { freelanceApi } from "@/lib/freelance-api";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import ClientProfileView from "@/app/profile/client/ClientProfileView";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";

function ClientProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 relative animate-pulse">
      <MarketplaceHeader />
      <main className="max-w-[1440px] w-full mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-20 md:pt-24 pb-8 flex flex-col gap-6 relative z-10">
        {/* Top Hero Banner & Client Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xs flex flex-col md:flex-row gap-6 items-start justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 flex-1">
            {/* Avatar Skeleton */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-200 dark:bg-zinc-800 shrink-0" />
            <div className="space-y-2.5 flex-1">
              <div className="flex items-center gap-2">
                <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
                <div className="h-5 w-20 bg-brand-primary/10 dark:bg-brand-primary/20 rounded-full" />
              </div>
              <div className="h-4 w-36 bg-slate-200 dark:bg-zinc-800 rounded" />
              <div className="flex items-center gap-4 pt-1">
                <div className="h-3.5 w-28 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-zinc-800 rounded" />
              </div>
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl p-3 text-center min-w-[90px] space-y-1">
                <div className="h-5 w-12 bg-slate-200 dark:bg-zinc-700 rounded mx-auto" />
                <div className="h-3 w-16 bg-slate-200 dark:bg-zinc-700 rounded mx-auto" />
              </div>
            ))}
          </div>
        </div>

        {/* 2-Column Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 Cols): Tabs & Project Feed */}
          <div className="lg:col-span-8 space-y-6">
            {/* Tabs Bar Skeleton */}
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex gap-3">
              <div className="h-9 w-32 bg-brand-primary/10 dark:bg-brand-primary/20 rounded-xl" />
              <div className="h-9 w-32 bg-slate-100 dark:bg-zinc-800 rounded-xl" />
            </div>

            {/* Project Card Skeletons */}
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1">
                      <div className="h-5 w-2/3 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
                      <div className="h-3.5 w-1/3 bg-slate-200 dark:bg-zinc-800 rounded" />
                    </div>
                    <div className="h-6 w-24 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
                  </div>
                  <div className="h-4 w-full bg-slate-200 dark:bg-zinc-800 rounded" />
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <div className="h-6 w-20 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                    <div className="h-6 w-20 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                    <div className="h-6 w-20 bg-slate-100 dark:bg-zinc-800 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (4 Cols): Sidebar Cards */}
          <div className="lg:col-span-4 space-y-6">
            {/* About Company Card Skeleton */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
              <div className="h-5 w-36 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
              <div className="space-y-2">
                <div className="h-3.5 w-full bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-3.5 w-5/6 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-3.5 w-4/6 bg-slate-200 dark:bg-zinc-800 rounded" />
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="h-4 w-40 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-4 w-32 bg-slate-200 dark:bg-zinc-800 rounded" />
              </div>
            </div>

            {/* Verifications Card Skeleton */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-3">
              <div className="h-5 w-40 bg-slate-200 dark:bg-zinc-800 rounded-lg" />
              <div className="space-y-2 pt-2">
                <div className="h-4 w-36 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-4 w-44 bg-slate-200 dark:bg-zinc-800 rounded" />
                <div className="h-4 w-32 bg-slate-200 dark:bg-zinc-800 rounded" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ClientProfileDashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get("tab") || "about";

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>({
    personal: {
      name: (session?.user?.name as string) || "",
      title: "",
      location: "",
      email: (session?.user?.email as string) || "",
      phone: "",
      bio: "",
      avatar: (session?.user?.image as string) || "",
      banner: "",
      id: "",
      roles: [] as string[],
      privacySettings: {} as Record<string, any>,
    },
    buyerProfile: null as any,
  });

  useEffect(() => {
    document.title = "Client Dashboard | FreelanceHub Professional";
  }, []);

  useEffect(() => {
    if (!session?.user?.id) return;
    const fetchAllData = async () => {
      try {
        const userData = await freelanceApi.getUserProfile();
        const userId = userData?.id || userData?._id;

        const [sellerData, clientProfileData, reviewsData, clientStats, projectsData] = await Promise.all([
          freelanceApi.getMyProfile().catch(() => null),
          freelanceApi.getMyClientProfile().catch(() => null),
          freelanceApi.getReviewsForUser(userId).catch(() => []),
          apiClient
            .get(`/freelance/projects/clients/${userId}/stats`)
            .then((res) => res.data)
            .catch(() => null),
          apiClient
            .get('/freelance/projects/me')
            .then((res) => res.data)
            .catch(() => []),
        ]);

        const sd = sellerData as any;

        setProfileData({
          personal: {
            name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || session?.user?.name || "",
            title: userData.professionalHeadline || sd?.professionalTitle || "",
            location:
              userData.location ||
              (userData.city ? `${userData.city}, ${userData.state}` : ""),
            email: userData.email,
            phone: userData.phoneNumber || "",
            bio: userData.bio || "",
            avatar: userData.avatar || "/default-avatar.png",
            banner: userData.bannerUrl || "",
            id: userId,
            roles: userData.roles || [],
            privacySettings: userData.privacySettings || {},
            createdAt: userData.createdAt,
            updatedAt: userData.updatedAt,
            paymentMethods: userData.paymentMethods || [],
          },
          clientProfile: clientProfileData?.clientProfile || {},
          buyerProfile: clientProfileData?.clientProfile || {},
          sellerProfile: sd,
          reviews: Array.isArray(reviewsData) ? reviewsData : [],
          clientStats: clientStats || {},
          projects: Array.isArray(projectsData) ? projectsData : [],
        });
      } catch (err) {
        console.error("Failed to load client profile data:", err);
        toast.error("Failed to load profile data");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [session?.user?.id]);

  if (loading) {
    return <ClientProfileSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 animate-fadeIn relative">
      <MarketplaceHeader />
      <main className="max-w-[1440px] w-full mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-20 md:pt-24 pb-8 flex flex-col gap-6 relative z-10">
        <ClientProfileView data={profileData} isOwnProfile={true} readOnly={false} initialTab={initialTab} />
      </main>
    </div>
  );
}
