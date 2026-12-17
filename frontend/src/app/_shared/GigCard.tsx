"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Bookmark, Loader2, Star, Clock, ArrowRight, Check, MapPin, ChevronLeft, ChevronRight, Plus, Play } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { Gig } from "@/types/freelance";
import { toast } from "sonner";

interface GigCardProps {
  gig: Gig;
  index?: number;
  isInitiallySaved?: boolean;
  onShare: (gig: Gig) => void;
  viewMode?: "grid" | "list";
}

function HoverVideo({ src, className, isHovered }: { src: string; className?: string; isHovered?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isHovered) {
      videoRef.current.play().catch(() => { });
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isHovered]);

  return (
    <video
      ref={videoRef}
      src={src}
      className={className}
      muted
      loop
      playsInline
      preload="metadata"
    />
  );
}

export default function GigCard({
  gig,
  index = 0,
  isInitiallySaved = false,
  onShare,
  viewMode = "grid",
}: GigCardProps) {
  const router = useRouter();
  const seller: any = gig.sellerId;
  const { data: session } = useSession();

  const isOwner = session?.user?.id === (seller?._id || seller?.id);
  const sellerName = seller
    ? (seller.name || `${seller.firstName || ''} ${seller.lastName || ''}`.trim() || seller.username || "FreelanceHub Specialist")
    : "FreelanceHub Specialist";
  const sellerAvatarUrl = seller?.avatar || seller?.image || seller?.profileImage || null;

  const [saved, setSaved] = useState(isInitiallySaved);
  const [saving, setSaving] = useState(false);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  // Synchronized media list (both images and video in user-selected cover order)
  const mediaList: Array<{ type: 'video' | 'image'; url: string }> = (() => {
    const rawImages = (gig.images && Array.isArray(gig.images)) ? gig.images.filter(Boolean) : [];
    const imgs = rawImages.map((url: string) => ({ type: 'image' as const, url }));
    const hasVideo = !!gig.videoUrl;

    if (hasVideo && gig.coverMediaType === 'video') {
      return [{ type: 'video' as const, url: gig.videoUrl! }, ...imgs];
    }
    if (hasVideo) {
      return [...imgs, { type: 'video' as const, url: gig.videoUrl! }];
    }
    return imgs;
  })();

  const currentMedia = mediaList[currentImgIndex] || mediaList[0];

  const sellerProfileId = seller?._id || seller?.id || (typeof gig.sellerId === "string" ? gig.sellerId : null);

  const handleSellerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sellerProfileId) {
      const profileUrl = `/profile/seller/${sellerProfileId}`;
      if (!session?.user) {
        router.push(`/login?callbackUrl=${encodeURIComponent(profileUrl)}`);
      } else {
        router.push(profileUrl);
      }
    }
  };

  const handlePrevMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (mediaList.length > 1) {
      setCurrentImgIndex((prev) => (prev === 0 ? mediaList.length - 1 : prev - 1));
    }
  };

  const handleNextMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (mediaList.length > 1) {
      setCurrentImgIndex((prev) => (prev === mediaList.length - 1 ? 0 : prev + 1));
    }
  };

  useEffect(() => {
    setSaved(isInitiallySaved);
  }, [isInitiallySaved]);

  const handleCardClick = () => {
    router.push(`/service/${gig._id}`);
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!session) {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    const previous = saved;
    setSaved(!previous);
    setSaving(true);
    try {
      if (previous) {
        await freelanceApi.unsaveGig(gig._id as string);
        toast.success("Removed from saved items");
      } else {
        await freelanceApi.saveGig(gig._id as string);
        toast.success("Saved to collections");
      }
    } catch (err) {
      setSaved(previous);
      toast.error("Failed to save item. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const shortTitle = gig.title?.replace(/\n/g, " ")?.replace(/\s+/g, " ")?.trim() || "";

  const getSellerLevelDisplay = () => {
    if (!seller?.level) return "New Seller";
    const levelStr = String(seller.level).toLowerCase();
    if (levelStr === "top_rated" || levelStr === "top rated") return "Top Rated";
    if (levelStr === "level_2" || levelStr === "level 2") return "Level 2";
    if (levelStr === "level_1" || levelStr === "level 1") return "Level 1";
    return "New Seller";
  };

  // ── List Layout ──────────────────────────────────────────────────
  if (viewMode === "list") {
    const listCover = mediaList[0];
    return (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut", delay: index * 0.04 }}
        onClick={handleCardClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="flex flex-col sm:flex-row bg-white dark:bg-zinc-900 rounded-2xl border border-slate-100 dark:border-zinc-800/60 overflow-hidden group cursor-pointer transition-all duration-300 ease-out shadow-xs hover:-translate-y-1 hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.09)] hover:border-slate-200/80 dark:hover:border-zinc-700/60 p-5 gap-6"
      >
        <div className="relative w-full sm:w-[220px] h-[140px] rounded-md overflow-hidden flex-shrink-0 bg-slate-50 dark:bg-zinc-800">
          {listCover?.type === 'video' ? (
            <div className="w-full h-full relative bg-slate-950 flex items-center justify-center">
              <HoverVideo
                src={listCover.url}
                isHovered={isHovered}
                className="w-full h-full object-cover"
              />
            </div>
          ) : listCover?.url ? (
            <img src={listCover.url} alt={gig.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
              <span className="text-slate-400 text-xs font-black uppercase tracking-wider">No Preview</span>
            </div>
          )}
          <button
            onClick={handleBookmark}
            disabled={saving}
            aria-label="Save gig"
            className={`group/bm absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 z-20 cursor-pointer shadow-2xs ${saved
                ? "opacity-100 bg-[#6941C6] text-white border border-[#6941C6] hover:bg-[#5932B6]"
                : "opacity-0 group-hover:opacity-100 bg-black/30 text-white/90 border border-white/20 hover:bg-[#6941C6] hover:text-white hover:scale-105"
              }`}
          >
            {saving ? (
              <Loader2 className="w-3 h-3 animate-spin text-white" />
            ) : (
              <Bookmark className={`w-3.5 h-3.5 transition-colors ${saved ? "fill-white text-white" : "text-white"}`} strokeWidth={2} />
            )}
          </button>
        </div>
        <div className="flex flex-col flex-grow min-w-0 justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">{sellerName}</span>
              <span className="text-xs font-semibold flex items-center gap-0.5">
                ★ {gig.rating !== undefined && gig.rating > 0 ? gig.rating.toFixed(1) : "0.0"}
                <span className="text-slate-400 font-normal">({gig.reviewCount ?? 0})</span>
              </span>
            </div>
            <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-100 line-clamp-1">{shortTitle}</h4>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-zinc-800 pt-3 text-xs font-medium text-slate-500">
            <span className="text-brand-primary dark:text-brand-primary-light text-lg font-bold">₹{gig.basicPackage?.price || 0}</span>
            <span>{gig.basicPackage?.deliveryDays || 0}d Delivery</span>
          </div>
        </div>
      </motion.div>
    );
  }

  // ── Grid Layout — pixel-perfect match to reference ───────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", delay: index * 0.05 }}
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="flex flex-col w-full h-full bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800/60 cursor-pointer group transition-all duration-300 ease-out overflow-hidden shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.05),0px_2px_4px_-1px_rgba(0,0,0,0.03)] hover:shadow-md hover:-translate-y-1 hover:border-slate-300 dark:hover:border-zinc-700"
    >
      {/* ── Edge-to-Edge Top Thumbnail ── */}
      <div className="w-full relative overflow-hidden bg-slate-100 dark:bg-zinc-800 rounded-t-xl flex-shrink-0 group/img" style={{ height: 165 }}>
        {currentMedia?.type === 'video' ? (
          <div className="w-full h-full relative bg-slate-950 flex items-center justify-center">
            <HoverVideo
              src={currentMedia.url}
              isHovered={isHovered}
              className="w-full h-full object-cover"
            />
          </div>
        ) : currentMedia?.type === 'image' && currentMedia.url ? (
          <img
            src={currentMedia.url}
            alt={gig.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
            <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Gig Preview</span>
          </div>
        )}

        {/* Media navigation arrows - only if multiple items exist */}
        {mediaList.length > 1 && (
          <>
            {/* Left Arrow */}
            <button
              onClick={handlePrevMedia}
              aria-label="Previous Media"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 text-slate-800 dark:text-zinc-100 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all duration-200 shadow-md hover:bg-white dark:hover:bg-zinc-800 hover:scale-110 active:scale-95 z-20 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />
            </button>

            {/* Right Arrow */}
            <button
              onClick={handleNextMedia}
              aria-label="Next Media"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 text-slate-800 dark:text-zinc-100 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all duration-200 shadow-md hover:bg-white dark:hover:bg-zinc-800 hover:scale-110 active:scale-95 z-20 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
            </button>

            {/* Pagination dots */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20 opacity-0 group-hover/img:opacity-100 transition-opacity duration-200">
              {mediaList.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); setCurrentImgIndex(i); }}
                  aria-label={`Go to media ${i + 1}`}
                  className={`rounded-full transition-all cursor-pointer ${i === currentImgIndex
                      ? "bg-white w-3 h-1.5 shadow-xs"
                      : "bg-white/60 hover:bg-white/90 w-1.5 h-1.5"
                    }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Bookmark utility action */}
        <button
          onClick={handleBookmark}
          disabled={saving}
          aria-label="Save gig"
          className={`group/bm absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 z-20 cursor-pointer shadow-2xs ${saved
              ? "opacity-100 bg-brand-primary text-white border border-brand-primary hover:bg-brand-primary-hover"
              : "opacity-0 group-hover:opacity-100 bg-black/30 text-white/90 border border-white/20 hover:bg-brand-primary hover:text-white hover:scale-105"
            }`}
        >
          {saving ? (
            <Loader2 className="w-3 h-3 animate-spin text-white" />
          ) : (
            <Bookmark
              className={`w-3.5 h-3.5 transition-colors ${saved
                  ? "fill-white text-white"
                  : "text-white/90 group-hover/bm:text-white"
                }`}
              strokeWidth={2}
            />
          )}
        </button>
      </div>

      {/* ── Content area ── */}
      <div className="flex flex-col flex-1 px-3.5 sm:px-4 pt-4 pb-3.5 sm:pb-4 gap-3">

        {/* Top Content Group (Avatar, Title, Tags) - Takes up available space */}
        <div className="flex flex-col flex-1 gap-2.5">

          {/* Row: Avatar + Name + Verify + Rating */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {/* Left: Avatar + seller name (Clickable -> Seller Public Profile) */}
            <div
              onClick={handleSellerClick}
              className="flex items-center gap-1.5 min-w-0 cursor-pointer group/seller hover:opacity-90 transition-opacity"
              title={`View ${sellerName}'s profile`}
            >
              {/* Avatar 24×24 */}
              <div className="relative shrink-0">
                {sellerAvatarUrl && !sellerAvatarUrl.includes('placehold.co') && !sellerAvatarUrl.includes('default.png') && !avatarError ? (
                  <img
                    src={sellerAvatarUrl}
                    alt={sellerName}
                    onError={() => setAvatarError(true)}
                    className="w-6 h-6 rounded-full object-cover group-hover/seller:ring-1 group-hover/seller:ring-brand-primary/50 transition-all"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-primary to-brand-primary-hover flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                    {sellerName?.charAt(0)?.toUpperCase() || 'F'}
                  </div>
                )}
                {/* Green dot */}
                <div className="absolute bottom-0 right-0 w-1.5 h-1.5 bg-emerald-500 rounded-full border border-white dark:border-zinc-900" />
              </div>

              {/* Name */}
              <span
                className="text-[13px] font-medium text-slate-500 dark:text-zinc-400 group-hover/seller:text-brand-primary dark:group-hover/seller:text-brand-primary-light transition-colors leading-tight truncate"
                style={{ maxWidth: 130 }}
              >
                {sellerName}
              </span>
            </div>

            {/* Right: Rating or New Indicator */}
            <div className="flex items-center gap-1 shrink-0">
              {gig.reviewCount && gig.reviewCount > 0 && gig.rating ? (
                <>
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100 font-mono tabular-nums">
                    {gig.rating.toFixed(1)}
                  </span>
                  <span className="text-xs font-normal text-slate-400 dark:text-zinc-500 font-mono tabular-nums">
                    ({gig.reviewCount})
                  </span>
                </>
              ) : (
                <span className="text-[10px] font-semibold text-slate-400 dark:text-zinc-500 bg-slate-50 dark:bg-zinc-800/50 px-2 py-0.5 rounded-full border border-slate-200/50 dark:border-zinc-700/50 uppercase tracking-wider shrink-0">
                  New
                </span>
              )}
            </div>
          </div>

          {/* Description / Title — Main focal point of the card */}
          <p className="text-sm sm:text-base font-[650] text-slate-900 dark:text-zinc-100 leading-snug line-clamp-2">
            {shortTitle}
          </p>

          {/* Tags — strictly single line with lightweight metadata styling */}
          <div className="flex flex-nowrap items-center gap-1.5 overflow-hidden w-full h-[24px] shrink-0">
            {gig.tags && gig.tags.length > 0 ? (
              (() => {
                const displayLimit = gig.tags.length <= 4 ? 4 : 3;
                const visibleTags = gig.tags.slice(0, displayLimit);
                const remainingCount = gig.tags.length - displayLimit;
                return (
                  <>
                    {visibleTags.map((tag: string) => (
                      <span
                        key={tag}
                        className="bg-slate-50/80 dark:bg-zinc-800/40 rounded-full border border-slate-200/40 dark:border-zinc-800/60 px-2 py-0.5 text-slate-500 dark:text-zinc-400 capitalize text-[10px] sm:text-[11px] font-medium whitespace-nowrap shrink-0 max-w-[140px] truncate"
                      >
                        {tag}
                      </span>
                    ))}
                    {remainingCount > 0 && (
                      <span className="bg-slate-50/60 dark:bg-zinc-800/30 text-slate-500 dark:text-zinc-400 font-medium text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded-full border border-slate-200/30 dark:border-zinc-800/40 whitespace-nowrap shrink-0">
                        +{remainingCount}
                      </span>
                    )}
                  </>
                );
              })()
            ) : (
              // Placeholder when no tags — keeps consistent card height
              <span className="text-xs text-slate-400 italic">No skills listed</span>
            )}
          </div>
        </div>

        {/* Footer Group (Price & Delivery) - Pushed to bottom */}
        <div className="mt-auto flex flex-col pt-2">
          {/* Price + Delivery row */}
          <div className="flex items-center justify-between">
            {/* Price with Starts prefix */}
            <div className="flex items-baseline gap-1 leading-tight">
              <span className="text-slate-500 dark:text-zinc-400 font-medium text-xs sm:text-[13px] select-none">
                Starts
              </span>
              <span className="text-slate-900 dark:text-zinc-50 font-bold text-sm sm:text-base font-mono tabular-nums">
                ₹{gig.basicPackage?.price?.toLocaleString('en-IN') || 0}
              </span>
            </div>

            {/* Delivery Pill — cleanly aligned */}
            <div className="flex items-center gap-1.5 bg-slate-100/90 dark:bg-zinc-800/80 px-2.5 py-1 rounded-[6px] border border-slate-200/60 dark:border-zinc-700/60">
              <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 shrink-0" strokeWidth={1.8} />
              <span className="font-semibold text-slate-700 dark:text-zinc-200 text-xs leading-none">
                {gig.basicPackage?.deliveryDays || 0} {gig.basicPackage?.deliveryDays === 1 ? "Day" : "Days"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
