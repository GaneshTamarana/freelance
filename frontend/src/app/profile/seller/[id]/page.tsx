"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Lock, Users } from "lucide-react";
import apiClient from "@/lib/api-client";
import { freelanceApi } from "@/lib/freelance-api";
import { useSocial } from "@/hooks/social/useSocial";

import SellerProfileView from "../SellerProfileView";
import MarketplaceHeader from "@/app/_shared/MarketplaceHeader";
import SellerWorkspaceHeader from "@/app/seller/components/layout/SellerWorkspaceHeader";
import { PublicProfileSkeleton } from "@/components/skeletons/variants/PublicProfileSkeleton";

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

export default function SellerPublicProfile() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const isPreview = searchParams?.get("preview") === "true";
  const { data: session } = useSession();
  const router = useRouter();

  const initialTab = searchParams?.get("tab") || "about";
  const [activeTab, setActiveTab] = useState<string | null>(initialTab);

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

      const [userRes, sellerData, socialRes, reviewsData, gigsData] = await Promise.all([
        apiClient.get(`/users/${profileId}`).then(res => res.data),
        apiClient.get(`/freelance/sellers/${profileId}/profile`).then(res => res.data).catch(() => null),
        apiClient.get(`/social/counts/${profileId}`).then(res => res.data).catch(() => ({ followers: 0, following: 0 })),
        apiClient.get(`/freelance/reviews/users/${profileId}`).then(res => res.data).catch(() => []),
        apiClient.get(`/freelance/sellers/${profileId}/gigs`).then(res => res.data).catch(() => []),
      ]);

      const socialCounts = (socialRes && typeof socialRes === 'object') ? socialRes : { followers: 0, following: 0 };

      return {
        user: userRes,
        seller: sellerData,
        social: socialCounts,
        reviews: Array.isArray(reviewsData) ? reviewsData : [],
        gigs: Array.isArray(gigsData) ? gigsData : [],
      };
    },
    enabled: isValidProfileId,
    staleTime: 5 * 60 * 1000,
  });

  const resolvedUserId = coreData?.user?.id || coreData?.user?._id;



  useEffect(() => {
    if (coreData) {
      const coreRoles = (coreData?.user?.roles || []).map((r: string) => r.toLowerCase());
      const profileHasClient = coreRoles.includes("client");
      const profileHasFreelancer = coreRoles.includes("freelancer") || coreRoles.includes("seller");
      const sellerOnboardingComplete = !!(coreData?.seller?.onboarding?.profileComplete);

      // If user is a Client (and hasn't completed seller onboarding), redirect to client profile
      if (profileHasClient && (!profileHasFreelancer || !sellerOnboardingComplete)) {
        const query = searchParams?.toString();
        const queryString = query ? `?${query}` : "";
        router.replace(`/profile/client/${profileId}${queryString}`);
        return;
      }

      document.title = `${coreData.user.firstName}'s Profile | FreelanceHub`;
      fetchFollowingIds();
    }
  }, [coreData, fetchFollowingIds, profileId, router, searchParams]);

  if (isCoreLoading) {
    return <PublicProfileSkeleton />;
  }

  const coreRoles = (coreData?.user?.roles || []).map((r: string) => r.toLowerCase());
  const profileHasClient = coreRoles.includes("client");
  const profileHasFreelancer = coreRoles.includes("freelancer") || coreRoles.includes("seller");
  // Seller profile onboarding must be complete (not just having the FREELANCER role)
  const sellerOnboardingComplete = !!(coreData?.seller?.onboarding?.profileComplete);
  // Profile is visible if:
  //   - USER has CLIENT role (CLIENT role = proof of completed client onboarding), OR
  //   - USER has FREELANCER/SELLER role AND completed seller onboarding (profileComplete = true)
  // Users with only the base USER role, or FREELANCER role but incomplete onboarding, are hidden.
  const hasFreelanceRole = profileHasClient || (profileHasFreelancer && sellerOnboardingComplete);

  if (isCoreError || !coreData || !hasFreelanceRole) {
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
              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100/50 text-indigo-650">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">Private Profile</h2>
              <p className="text-slate-500 text-sm font-medium leading-relaxed">
                This user's profile is set to private. Only the profile owner and system administrators can view their details.
              </p>
              <button
                onClick={() => router.push("/client/marketplace")}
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
          onClick={() => router.push("/client/marketplace")}
          className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg active:scale-95 cursor-pointer uppercase tracking-widest text-xs"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  // Map and join profile metadata
  const userData = coreData.user;
  const sd = sellerData || coreData.seller;
  const socialCounts = (coreData?.social && typeof coreData.social === 'object') ? coreData.social : { followers: 0, following: 0 };

  const isOwnProfile = !!(
    currentUserId && (
      currentUserId === resolvedUserId ||
      (currentUserUsername && (profileId === currentUserUsername || userData.username === currentUserUsername))
    ) && !isPreview
  );

  const profile = {
    personal: {
      name: `${userData.firstName} ${userData.lastName}`,
      title: userData.professionalHeadline || sd?.professionalTitle || "No Title Set",
      location: userData.location || sd?.location || (userData.city ? `${userData.city}${userData.state ? `, ${userData.state}` : ''}` : userData.country || sd?.city || "India"),
      email: userData.email,
      dob: userData.dob || "",
      gender: userData.gender || "",
      phone: userData.phone || "",
      followers: (socialCounts?.followers ?? 0).toString(),
      following: (socialCounts?.following ?? 0).toString(),
      bio: decodeHtml(userData.bio),
      avatar: sd?.avatar || userData.avatar || "/default-avatar.png",
      banner: sd?.bannerUrl || userData.bannerUrl || "",
      username: userData.username || "",
      id: resolvedUserId,
      roles: userData.roles || [],
      privacySettings: userData.privacySettings || {},
    },
    professional: {
      role: sd?.professionalTitle || "",
      company: sd?.companies?.[0] || "",
      experience: sd?.experienceYears ? `${sd.experienceYears} Years` : "",
      availability:
        sd?.availabilityStatus === "busy"
          ? "Busy"
          : sd?.availabilityStatus === "away"
            ? "Away"
            : sd?.availabilityStatus === "available"
              ? "Open to work"
              : "",
    },
    skills: userData.candidateData?.skills || [],
    candidateData: userData.candidateData || null,
    experience: userData.experience || [],
    education: userData.education || { degree: "", university: "", classOf: "" },
    certifications: userData.certifications || [],
    languages: (userData.languages || []).map((l: any) => {
      const rawStr = typeof l === "string" ? l : (l?.name || String(l));
      const levelMatch = rawStr.match(/\((Fluent|Native|Conversational|Basic)\)/i);
      const cleanName = rawStr.replace(/\s*\((Fluent|Native|Conversational|Basic)\)/gi, "").trim();
      const level = typeof l === "object" && l?.level ? l.level : (levelMatch ? levelMatch[1] : "Fluent");
      return { name: cleanName, level, progress: 90 };
    }),
    interests: userData.interests || [],
    sellerProfile: sd,
    portfolioCount: sd?.portfolio?.length || 0,
    reviewsCount: Array.isArray(coreData?.reviews) ? coreData.reviews.length : 0,
    reviews: Array.isArray(coreData?.reviews) ? coreData.reviews : [],
    gigs: Array.isArray(coreData?.gigs) ? coreData.gigs : [],
  };

  const roles: string[] = ((session?.user as any)?.roles || currentUserData?.roles || []).map((r: string) => r.toLowerCase());
  const hasFreelancerRole = roles.includes("freelancer") || roles.includes("seller");
  const hasClientRole = roles.includes("client");
  const isFreelancerOnly = hasFreelancerRole && !hasClientRole;
  const viewParam = searchParams?.get("view");
  const showSellerHeader = isFreelancerOnly || viewParam === "client" || viewParam === "seller";

  return (
    <div className="min-h-screen bg-[#f8fafc] font-plus-jakarta pb-12">
      {showSellerHeader ? <SellerWorkspaceHeader /> : <MarketplaceHeader />}

      <main className="max-w-[1440px] w-full mx-auto px-2 sm:px-6 md:px-8 lg:px-10 pt-20 md:pt-24 pb-8 flex flex-col gap-6 relative z-10">
        <SellerProfileView data={profile} isOwnProfile={isOwnProfile} initialTab={activeTab || "about"} />
      </main>
    </div>
  );
}
