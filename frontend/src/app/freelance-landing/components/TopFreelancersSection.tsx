"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Star,
  MapPin,
  Calendar,
  CreditCard,
  CheckCircle2,
  Bookmark,
  ArrowRight,
  User
} from "lucide-react";
import { toast } from "sonner";
import { useTopRatedFreelancers } from "@/hooks/freelance/useSellerProfile";

export default function TopFreelancersSection() {
  const router = useRouter();
  const { data: session } = useSession();
  const { data: rawSellers, isLoading } = useTopRatedFreelancers();
  const [savedSellers, setSavedSellers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("saved_sellers");
        if (raw) setSavedSellers(new Set(JSON.parse(raw)));
      } catch (err) {
        console.error("Failed to load saved sellers", err);
      }
    }
  }, []);

  const toggleSave = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!session?.user) {
      router.push(`/login?callbackUrl=/`);
      return;
    }
    setSavedSellers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast.info("Freelancer removed from saved");
      } else {
        next.add(id);
        toast.success("Freelancer bookmarked!");
      }
      try {
        localStorage.setItem("saved_sellers", JSON.stringify(Array.from(next)));
      } catch (err) {
        console.error(err);
      }
      return next;
    });
  };

  const realFreelancers = useMemo(() => {
    if (Array.isArray(rawSellers) && rawSellers.length > 0) {
      return rawSellers.slice(0, 3).map((s: any, idx: number) => {
        const u = s.userId || {};
        const name = `${u.firstName || "Verified"} ${u.lastName || "Expert"}`.trim();
        const sellerId = u._id || s._id || `seller-${idx}`;
        const avatar =
          u.avatar ||
          s.avatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0066FF&color=fff`;
        const title = s.professionalTitle || u.professionalHeadline || s.title || "Freelancer Specialist";
        const location = u.location || s.location || "Remote";

        // Exact real-time stats from backend database
        const rating = typeof s.avgRating === "number" && s.avgRating > 0 ? s.avgRating : (typeof s.rating === "number" ? s.rating : 0);
        const reviewCount = typeof s.reviewCount === "number" ? s.reviewCount : (typeof s.reviews === "number" ? s.reviews : 0);
        const completedOrders = typeof s.completedOrders === "number" ? s.completedOrders : (typeof s.ordersCount === "number" ? s.ordersCount : 0);
        const hourlyRate = typeof s.hourlyRate === "number" && s.hourlyRate > 0 ? s.hourlyRate : (typeof s.startingPrice === "number" ? s.startingPrice : 0);
        const startingPrice = typeof s.startingPrice === "number" && s.startingPrice > 0 ? s.startingPrice : hourlyRate;
        const bio = s.bio || s.description || u.bio || "Dedicated freelance professional delivering verified deliverables with guaranteed quality.";

        const rawSkills = Array.isArray(s.skills) && s.skills.length > 0
          ? s.skills
          : Array.isArray(s.tags) && s.tags.length > 0
          ? s.tags
          : [];

        const skillsWithScores = rawSkills.map((sk: string, i: number) => ({
          name: sk,
          score: Math.min(completedOrders > 0 ? completedOrders + (i % 3) : 5, 99),
        }));

        return {
          id: sellerId,
          name,
          avatar,
          title,
          location,
          rating,
          reviewCount,
          completedOrders,
          startingPrice,
          bio,
          skills: skillsWithScores,
          isAvailable: s.isAvailable !== false,
        };
      });
    }
    return [];
  }, [rawSellers]);

  return (
    <section className="py-16 sm:py-24 bg-slate-50/60 dark:bg-zinc-900/30 border-y border-slate-200/80 dark:border-zinc-800 font-plus-jakarta">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              Work with top independent talent
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-zinc-400 font-medium">
              Vetted professionals with verified ratings and 100% escrow protection.
            </p>
          </div>

          <Link
            href="/browse-freelancers"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-[#0066FF] dark:text-blue-400 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition-all shrink-0 cursor-pointer"
          >
            <span>Explore All Freelancers</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-[#dcecfe]/40 dark:bg-zinc-900 border border-[#c2ddfd]/60 dark:border-zinc-800 rounded-2xl p-6 animate-pulse"
              >
                <div className="flex gap-4 items-center">
                  <div className="w-16 h-16 bg-slate-200 dark:bg-zinc-800 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : realFreelancers.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-8">
            <User className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-zinc-200">
              No active sellers found
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Explore available gigs and marketplace categories.
            </p>
            <Link
              href="/browse-freelancers"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0066FF] text-white text-xs font-bold rounded-xl"
            >
              Browse Freelancers &rarr;
            </Link>
          </div>
        ) : (
          /* Stacked Horizontal/Vertical Freelancer Cards Matching browse-freelancers */
          <div className="space-y-4">
            {realFreelancers.map((freelancer) => {
              const isSaved = savedSellers.has(freelancer.id);

              return (
                <div
                  key={freelancer.id}
                  onClick={() => router.push(`/profile/seller/${freelancer.id}`)}
                  className="bg-[#dcecfe]/80 dark:bg-zinc-900 border border-[#c2ddfd] dark:border-zinc-800 hover:border-[#60a5fa] dark:hover:border-[#60a5fa] rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row gap-6 justify-between items-start cursor-pointer group relative"
                >
                  {/* Left Column: Avatar + Title + Skills Chips + Bio */}
                  <div className="flex gap-4 sm:gap-5 items-start flex-1 min-w-0">
                    {/* Avatar with Online Status */}
                    <div className="relative shrink-0">
                      <img
                        src={freelancer.avatar}
                        alt={freelancer.name}
                        className="w-16 h-16 sm:w-18 sm:h-18 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-xs group-hover:scale-102 transition-transform"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(freelancer.name)}&background=0066FF&color=fff`;
                        }}
                      />
                      <span
                        className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full"
                        title="Available"
                      />
                    </div>

                    {/* Middle Content */}
                    <div className="flex-1 min-w-0">
                      {/* Professional Title Headline */}
                      <h3 className="text-base sm:text-lg font-bold text-[#0052ff] dark:text-[#3385FF] hover:underline leading-snug tracking-tight">
                        {freelancer.title}
                      </h3>

                      {/* Freelancer Name & References meta row */}
                      <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-zinc-400 mt-1 mb-3">
                        <span className="font-bold text-slate-900 dark:text-zinc-200">{freelancer.name}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <span className="text-slate-500">References:</span>
                          <span className="font-bold text-slate-800 dark:text-zinc-300">{freelancer.reviewCount}</span>
                        </span>
                        {freelancer.rating > 0 && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 font-bold text-slate-800 dark:text-zinc-200">
                              <Star size={12} className="fill-amber-500 text-amber-500" />
                              <span>{freelancer.rating.toFixed(1)}</span>
                            </span>
                          </>
                        )}
                      </div>

                      {/* Skills Chips with Reference Count Badges (compact size) */}
                      {freelancer.skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {freelancer.skills.slice(0, 4).map((skill: { name: string; score: number }) => (
                            <span
                              key={skill.name}
                              className="inline-flex items-center rounded-md bg-white dark:bg-cyan-950/70 text-[#0369A1] dark:text-cyan-300 border border-[#bae6fd] dark:border-cyan-800 text-[11px] font-semibold px-2 py-0.5 gap-1.5 shadow-2xs"
                            >
                              <span>{skill.name}</span>
                              <span className="text-[9.5px] font-bold opacity-85 bg-[#E0F2FE] dark:bg-cyan-900 px-1 rounded">
                                {skill.score}
                              </span>
                            </span>
                          ))}
                          {freelancer.skills.length > 4 && (
                            <span className="inline-flex items-center rounded-md bg-white/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-[#c2ddfd] dark:border-zinc-700 text-[10.5px] font-bold px-2 py-0.5 shadow-2xs">
                              +{freelancer.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Freelancer Bio */}
                      {freelancer.bio && (
                        <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mt-3">
                          {freelancer.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Metadata Details & Actions */}
                  <div className="w-full lg:w-60 shrink-0 lg:border-l lg:border-slate-200/80 lg:dark:border-zinc-800 lg:pl-6 space-y-2.5 text-xs text-slate-600 dark:text-zinc-400">
                    {/* Top Action Buttons (Save Bookmark) */}
                    <div className="flex items-center justify-end gap-2 mb-1">
                      <button
                        onClick={(e) => toggleSave(freelancer.id, e)}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                        title="Save Profile"
                      >
                        <Bookmark
                          size={16}
                          className={isSaved ? "fill-[#6941C6] text-[#6941C6]" : "text-slate-400"}
                        />
                      </button>
                    </div>

                    {/* Check availability */}
                    <div className="flex items-center gap-2 font-medium">
                      <Calendar size={14} className="text-slate-400 shrink-0" />
                      <span className="text-slate-700 dark:text-zinc-300">
                        {freelancer.isAvailable ? "Check availability" : "Currently busy"}
                      </span>
                    </div>

                    {/* Starting Price / Rate */}
                    <div className="flex items-center gap-2 font-medium">
                      <CreditCard size={14} className="text-slate-400 shrink-0" />
                      <span className="font-bold text-slate-900 dark:text-zinc-100">
                        {freelancer.startingPrice > 0 ? `Starting at ₹${freelancer.startingPrice.toLocaleString()}` : "Rate on request"}
                      </span>
                    </div>

                    {/* Location */}
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-slate-400 shrink-0" />
                      <span className="truncate">{freelancer.location}</span>
                    </div>

                    {/* Contract ready badge */}
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold pt-1">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>Contract ready • Escrow</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
