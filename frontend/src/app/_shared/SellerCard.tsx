"use client";

import React, { useState } from "react";
import { Bookmark, Star, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

interface SellerCardProps {
  seller: any;
  isSaved?: boolean;
  onToggleSave?: (e: React.MouseEvent, seller: any) => void;
  index?: number;
}

export default function SellerCard({
  seller,
  isSaved = false,
  onToggleSave,
  index = 0,
}: SellerCardProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [imgError, setImgError] = useState(false);

  const u = seller?.userId || seller || {};
  const sellerId = u._id || u.id || seller?._id || seller?.id;

  const firstName = seller?.firstName || u.firstName || "";
  const lastName = seller?.lastName || u.lastName || "";
  const name =
    seller?.displayName ||
    seller?.name ||
    `${firstName} ${lastName}`.trim() ||
    u.name ||
    u.displayName ||
    "Freelancer";

  const rawAvatar = seller?.avatar || u.avatar || seller?.image || u.image || seller?.profilePicture || u.profilePicture || "";
  const hasValidAvatar =
    Boolean(rawAvatar) &&
    !rawAvatar.includes("default.png") &&
    !rawAvatar.includes("placehold.co") &&
    !rawAvatar.includes("dicebear.com") &&
    !imgError;

  const role =
    seller?.professionalTitle ||
    seller?.title ||
    u.professionalTitle ||
    "Service Provider";

  const bio =
    seller?.description ||
    seller?.bio ||
    u.description ||
    u.bio ||
    "Experienced freelancer delivering high quality work.";

  const skillsArr = Array.isArray(seller?.skills)
    ? seller.skills.map((sk: any) => (typeof sk === "string" ? sk : sk.name))
    : Array.isArray(seller?.tags)
    ? seller.tags
    : [];

  const price = seller?.startingPrice ?? seller?.hourlyRate ?? seller?.price ?? 1000;
  const isVerified = seller?.isVerified || u?.isVerified || seller?.badge === "TOP RATED" || true;

  const ratingNum = typeof seller?.rating === "number" ? seller.rating : (seller?.avgRating || 4.8);
  const ratingStr = ratingNum ? Number(ratingNum).toFixed(1) : "4.8";

  const reviewCountNum =
    typeof seller?.reviewCount === "number"
      ? seller.reviewCount
      : typeof seller?.reviews === "number"
      ? seller.reviews
      : 0;

  const completedOrdersCount =
    typeof seller?.completedOrders === "number"
      ? seller.completedOrders
      : typeof seller?.ordersCount === "number"
      ? seller.ordersCount
      : 0;

  const handleCardClick = () => {
    if (sellerId) {
      const profileUrl = `/profile/seller/${sellerId}`;
      if (!session?.user) {
        router.push(`/login?callbackUrl=${encodeURIComponent(profileUrl)}`);
      } else {
        router.push(profileUrl);
      }
    }
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(e, seller);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="w-full bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl p-4 sm:p-[18px] flex flex-col justify-between relative h-auto shadow-[0px_4px_6px_-1px_rgba(0,0,0,0.05),0px_2px_4px_-1px_rgba(0,0,0,0.03)] hover:shadow-md hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
    >
      <div>
        {/* Top Badge & Bookmark Row */}
        <div className="flex items-center justify-between mb-3">
          <span className="bg-purple-100/90 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full leading-none flex items-center gap-1.5">
            <svg className="w-3 h-3 text-purple-700 dark:text-purple-300 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12 2C12 7.52285 7.52285 12 2 12C7.52285 12 12 16.4771 12 22C12 16.4771 16.4771 12 22 12C16.4771 12 12 7.52285 12 2Z" />
            </svg>
            TOP RATED
          </span>

          <button
            onClick={handleBookmarkClick}
            className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 cursor-pointer shadow-2xs ${
              isSaved
                ? "bg-[#6941C6] text-white border border-[#6941C6] hover:bg-[#5932B6]"
                : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-400 hover:bg-[#6941C6] hover:text-white"
            }`}
            title={isSaved ? "Saved" : "Save Seller"}
          >
            <Bookmark
              className={`w-3.5 h-3.5 transition-colors ${
                isSaved ? "fill-white text-white" : ""
              }`}
              strokeWidth={2}
            />
          </button>
        </div>

        {/* Avatar + Info Header */}
        <div className="flex items-center gap-3.5 sm:gap-4 pb-3.5 mb-3.5 border-b border-slate-100 dark:border-zinc-800/80">
          {/* Avatar (80px - 92px) */}
          <div className="relative w-20 h-20 sm:w-23 sm:h-23 rounded-full shrink-0">
            {hasValidAvatar ? (
              <img
                src={rawAvatar}
                alt={name}
                onError={() => setImgError(true)}
                className="w-20 h-20 sm:w-23 sm:h-23 rounded-full object-cover shadow-xs border border-slate-100 dark:border-zinc-800"
              />
            ) : (
              <div className="w-20 h-20 sm:w-23 sm:h-23 rounded-full bg-gradient-to-br from-[#6941C6] to-[#4F28A4] flex items-center justify-center text-white font-extrabold text-xl sm:text-2xl tracking-wider select-none shadow-xs border border-purple-300/30">
                {getInitials(name)}
              </div>
            )}
            {isVerified && (
              <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#6B21A8] border-2 border-white dark:border-zinc-900 flex items-center justify-center shadow-xs">
                <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            )}
          </div>

          {/* Name + Role + Skills Column */}
          <div className="flex flex-col min-w-0 flex-1 justify-center">
            {/* Name */}
            <h4 className="text-[17px] sm:text-[18px] font-bold text-slate-900 dark:text-zinc-100 leading-snug truncate mb-0.5">
              {name}
            </h4>

            {/* Role Title */}
            <div className="flex items-center">
              <span className="text-[13px] sm:text-sm font-medium text-slate-500 dark:text-zinc-400 truncate">
                {role}
              </span>
            </div>

            {/* Tags Row */}
            {skillsArr.length > 0 && (
              <p className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-zinc-200 truncate leading-tight mt-1.5 sm:mt-2">
                {skillsArr.slice(0, 4).join(" · ")}
              </p>
            )}
          </div>
        </div>

        {/* Bio / Description */}
        <p className="text-xs sm:text-[13px] font-medium text-slate-600 dark:text-zinc-400 leading-snug line-clamp-2 min-h-[34px] mb-3">
          {bio}
        </p>
      </div>

      {/* Bottom Metadata Row */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800/80 text-xs sm:text-sm">
        {/* Price */}
        <div className="flex items-baseline gap-1 leading-tight">
          <span className="text-slate-400 dark:text-zinc-500 font-normal text-xs sm:text-[13px] select-none">
            Starts
          </span>
          <span className="text-slate-900 dark:text-zinc-50 font-extrabold text-sm sm:text-base font-mono tabular-nums">
            ₹{typeof price === "number" ? price.toLocaleString("en-IN") : price}
          </span>
        </div>

        {/* Vertical Separator */}
        <div className="w-px h-4.5 bg-slate-300 dark:bg-zinc-700 shrink-0" />

        {/* Completed Orders or No orders */}
        <div className="flex items-center gap-1">
          {completedOrdersCount > 0 ? (
            <>
              <span className="font-extrabold text-slate-900 dark:text-zinc-50 text-xs sm:text-sm font-mono tabular-nums">
                {completedOrdersCount}
              </span>
              <span className="text-slate-400 dark:text-zinc-500 font-normal text-xs sm:text-sm">
                Orders
              </span>
            </>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500 font-normal text-xs sm:text-sm">
              No orders
            </span>
          )}
        </div>

        {/* Vertical Separator */}
        <div className="w-px h-4.5 bg-slate-300 dark:bg-zinc-700 shrink-0" />

        {/* Rating */}
        <div className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
          <span className="font-extrabold text-slate-900 dark:text-zinc-50 text-xs sm:text-sm font-mono tabular-nums">
            {ratingStr}
          </span>
          {reviewCountNum > 0 && (
            <span className="text-slate-400 dark:text-zinc-500 font-normal text-xs">
              ({reviewCountNum})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function getInitials(nameStr: string): string {
  if (!nameStr || typeof nameStr !== "string") return "F";
  const parts = nameStr.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length > 0) {
    return parts[0][0].toUpperCase();
  }
  return "F";
}
