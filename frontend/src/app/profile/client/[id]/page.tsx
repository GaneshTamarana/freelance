"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Lock, Users } from "lucide-react";
import apiClient from "@/lib/api-client";
import { freelanceApi } from "@/lib/freelance-api";
import { useSocial } from "@/hooks/social/useSocial";

import ClientProfileView from "../ClientProfileView";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";

const Shimmer = ({ className = "", circle = false }: { className?: string; circle?: boolean }) => (
  <div
    className={`relative overflow-hidden bg-slate-100 ${circle ? "rounded-full" : "rounded-[12px]"} ${className}`}
  >
    <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-slate-100 via-white to-slate-100" style={{ backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)' }} />
  </div>
);

function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-20 sm:pt-24">
        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 mb-8 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col md:flex-row gap-8 relative overflow-hidden">
          {/* Avatar */}
          <div className="relative shrink-0">
            <Shimmer circle className="w-24 h-24 sm:w-[120px] sm:h-[120px]" />
            <Shimmer circle className="w-4 h-4 absolute bottom-2 right-2 border-2 border-white" />
          </div>

          {/* Info */}
          <div className="flex-1 pt-1 sm:pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
              <Shimmer className="w-40 h-8 sm:h-9" />
              <Shimmer className="w-4 h-4 rounded-full" />
              <Shimmer className="w-28 h-6 rounded-full" />
            </div>

            <Shimmer className="w-full max-w-md h-5 sm:h-6 mb-4" />

            <div className="flex flex-wrap items-center gap-4">
              <Shimmer className="w-32 h-4" />
              <Shimmer className="w-24 h-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function decodeHtml(raw: string | undefined | null): string {
  if (!raw) return "";
  if (typeof window !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(raw, "text/html");
      return doc.documentElement.textContent ?? raw;
    } catch {
      /* fall through */
    }
  }
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export default function ClientPublicProfile() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const isPreview = searchParams?.get("preview") === "true";
  const { data: session } = useSession();
  const router = useRouter();

  const activeTab = searchParams?.get("tab") || "about";
  const fetchFollowingIds = useSocial(s => s.fetchFollowingIds);

  // Fetch current user info
  const { data: currentUserData } = useQuery({
    queryKey: ['current-user-profile'],
    queryFn: () => freelanceApi.getUserProfile().catch(() => null),
    staleTime: 5 * 60 * 1000,
  });

  const currentUserId = (session?.user as any)?.id || (session?.user as any)?._id || currentUserData?.id || currentUserData?._id;
  const currentUserUsername = currentUserData?.username || (session?.user as any)?.username;
  const rawId = typeof id === 'string' ? id : Array.isArray(id) ? id[0] : '';
  const profileId = rawId?.trim() || '';
  const isValidProfileId = Boolean(
    profileId &&
    profileId !== 'freelancer' &&
    profileId !== 'client' &&
    profileId !== 'undefined' &&
    profileId !== 'null'
  );

  const { data: coreData, isLoading: isCoreLoading, isError: isCoreError, error } = useQuery({
    queryKey: ['public-profile', profileId],
    queryFn: async () => {
      if (!isValidProfileId) return null;

      const [userRes, socialRes, reviewsData, statsData, clientProfileRes] = await Promise.all([
        apiClient.get(`/users/${profileId}`).then(res => res.data),
        apiClient.get(`/social/counts/${profileId}`).then(res => res.data).catch(() => ({ followers: 0, following: 0 })),
        apiClient.get(`/freelance/reviews/users/${profileId}`).then(res => res.data).catch(() => []),
        apiClient.get(`/freelance/projects/clients/${profileId}/stats`).then(res => res.data).catch(() => null),
        apiClient.get(`/freelance/clients/${profileId}/profile`).then(res => res.data).catch(() => null),
      ]);

      const userData = userRes;
      const socialCounts = (socialRes && typeof socialRes === 'object') ? socialRes : { followers: 0, following: 0 };
      const clientProfileData = clientProfileRes?.clientProfile || {};

      return {
        user: userRes,
        socialCounts: socialCounts,
        clientProfile: clientProfileData,
        profile: {
          personal: {
            name: `${userData.firstName} ${userData.lastName}`,
            title: userData.professionalHeadline || "No Title Set",
            location:
              userData.location ||
              (userData.city ? `${userData.city}, ${userData.state}` : ""),
            email: userData.email,
            dob: (userData as any).dob || "",
            gender: (userData as any).gender || "",
            phone: userData.phoneNumber || "",
            followers: (socialCounts?.followers ?? 0).toString(),
            following: (socialCounts?.following ?? 0).toString(),
            bio: decodeHtml(userData.bio),
            avatar: userData.avatar || "/default-avatar.png",
            banner: userData.bannerUrl || "",
            username: userData.username || userData.email?.split("@")[0] || "",
            id: profileId,
            roles: userData.roles || [],
            privacySettings: userData.privacySettings || {},
            createdAt: userData.createdAt,
            updatedAt: userData.updatedAt,
            paymentMethods: userData.paymentMethods || [],
          },
          buyerProfile: clientProfileData,
          clientProfile: clientProfileData,
          reviews: Array.isArray(reviewsData) ? reviewsData : (statsData?.reviews || []),
          clientStats: statsData || {},
          projects: statsData?.activeProjects || [],
        }
      };
    },
    enabled: isValidProfileId,
    staleTime: 5 * 60 * 1000,
  });

  const resolvedUserId = coreData?.user?.id || coreData?.user?._id;

  useEffect(() => {
    if (coreData) {
      document.title = `${coreData.user.firstName}'s Profile | FreelanceHub`;
      fetchFollowingIds();
    }
  }, [coreData, fetchFollowingIds]);

  if (isCoreLoading) {
    return <ProfileSkeleton />;
  }

  if (isCoreError || !coreData) {
    const isPrivateError = (error as any)?.response?.status === 403;

    if (isPrivateError) {
      return (
        <div className="min-h-screen bg-[#f8fafc] font-plus-jakarta flex flex-col items-center">
          {/* Sticky header */}
          <div className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 sm:px-8">
            <div className="max-w-[1400px] mx-auto flex items-center justify-between h-16">
              <button
                onClick={() => router.back()}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-black text-xs uppercase tracking-widest transition-colors group cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>Back</span>
              </button>
              <h1 className="text-xs font-black text-gray-800 uppercase tracking-widest">Private Profile</h1>
              <div className="w-16" />
            </div>
          </div>

          <div className="flex-grow flex items-center justify-center p-6 text-center">
            <div className="bg-white/70 backdrop-blur-xl border border-white/40 p-6 rounded-2xl shadow-xl max-w-md w-full flex flex-col items-center gap-5 animate-fadeIn">
              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100/50 text-indigo-600">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">Private Profile</h2>
              <p className="text-slate-500 text-sm font-medium leading-relaxed">
                This user's profile is set to private. Only the profile owner and system administrators can view their details.
              </p>
              <button
                onClick={() => router.push(showSellerHeader ? "/seller/marketplace" : "/client/marketplace")}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/10 active:scale-95 cursor-pointer uppercase tracking-wider text-xs"
              >
                Return to Marketplace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mb-2">
          <Users size={40} className="text-red-400" />
        </div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">User Not Found</h2>
        <p className="text-slate-500 max-w-sm mb-4 font-medium">The profile you are looking for might have been removed or the link is incorrect.</p>
        <button
          onClick={() => router.push(showSellerHeader ? "/seller/marketplace" : "/client/marketplace")}
          className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg active:scale-95 cursor-pointer uppercase tracking-widest text-xs"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  // Map and join profile metadata
  const userData = coreData.user;
  const socialCounts = (coreData?.socialCounts && typeof coreData.socialCounts === 'object') ? coreData.socialCounts : { followers: 0, following: 0 };

  const isOwnProfile = !!(
    currentUserId && (
      currentUserId === resolvedUserId ||
      (currentUserUsername && (profileId === currentUserUsername || userData.username === currentUserUsername))
    ) && !isPreview
  );

  const clientProfileData = (coreData as any)?.clientProfile || {};

  const profile = {
    personal: {
      name: `${userData.firstName} ${userData.lastName}`,
      title: userData.professionalHeadline || "No Title Set",
      location: userData.location || "",
      email: userData.email,
      dob: userData.dob || "",
      gender: userData.gender || "",
      phone: userData.phoneNumber || userData.phone || "",
      followers: (socialCounts?.followers ?? 0).toString(),
      following: (socialCounts?.following ?? 0).toString(),
      bio: decodeHtml(userData.bio),
      avatar: userData.avatar || "/default-avatar.png",
      banner: userData.bannerUrl || "",
      username: userData.username || "",
      id: resolvedUserId,
      roles: userData.roles || [],
      privacySettings: userData.privacySettings || {},
      createdAt: userData.createdAt,
      updatedAt: userData.updatedAt,
      paymentMethods: userData.paymentMethods || [],
    },
    buyerProfile: clientProfileData,
    clientProfile: clientProfileData,
    reviews: coreData.profile.reviews || [],
    clientStats: coreData.profile.clientStats || {},
    projects: coreData.profile.projects || [],
  };

  const roles = (session?.user as any)?.roles || currentUserData?.roles || [];
  const hasSellerRole = roles.some((r: string) => ["freelancer", "seller"].includes(r.toLowerCase()));
  const viewParam = searchParams?.get("view");
  const fromParam = searchParams?.get("from");
  const isBuyerExplicit = viewParam === "buyer" || fromParam === "buyer" || viewParam === "marketplace";
  const showSellerHeader = hasSellerRole && !isBuyerExplicit;

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-plus-jakarta pb-12 animate-fadeIn relative">
      {showSellerHeader ? <SellerWorkspaceHeader /> : <MarketplaceHeader />}
      <main className="max-w-[1440px] w-full mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-20 md:pt-24 pb-8 flex flex-col gap-6 relative z-10">
        {isOwnProfile && (
          <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-2xl px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
            <span className="text-brand-primary font-semibold">
              You are viewing your public client profile as other users see it.
            </span>
            <button
              onClick={() => router.push("/client/profile/edit")}
              className="px-4 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-bold rounded-xl transition-all shadow-xs cursor-pointer shrink-0"
            >
              Edit Profile
            </button>
          </div>
        )}
        <ClientProfileView data={profile} isOwnProfile={isOwnProfile} readOnly={!isOwnProfile} initialTab={activeTab || "about"} />
      </main>
    </div>
  );
}
