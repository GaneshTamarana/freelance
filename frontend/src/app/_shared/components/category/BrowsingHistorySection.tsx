"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Bookmark, Loader2 } from "lucide-react";
import { useGigs } from "@/hooks/freelance/useGigs";
import { useSession } from "next-auth/react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

export interface HistoryItem {
  id: string;
  title: string;
  image: string;
  badge?: string | null;
  price?: number;
  slug?: string;
  sellerId?: string;
  sellerName?: string;
  sellerAvatar?: string;
}

export default function BrowsingHistorySection() {
  const router = useRouter();
  const { data: session } = useSession();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data: gigsData, isLoading } = useGigs({ limit: 12 });
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [isCleared, setIsCleared] = useState(false);

  // Fetch initial saved state for current user
  useEffect(() => {
    if (session?.user) {
      freelanceApi
        .getSavedGigs()
        .then((savedGigs) => {
          if (Array.isArray(savedGigs)) {
            const favMap: Record<string, boolean> = {};
            savedGigs.forEach((g: any) => {
              favMap[g._id || g.id] = true;
            });
            setFavorites((prev) => ({ ...favMap, ...prev }));
          }
        })
        .catch(() => {});
    }
  }, [session]);

  const toggleFavorite = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session) {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    const previousFavState = !!favorites[id];
    setFavorites((prev) => ({ ...prev, [id]: !previousFavState }));

    try {
      if (previousFavState) {
        await freelanceApi.unsaveGig(id);
        toast.success("Removed from saved items");
      } else {
        await freelanceApi.saveGig(id);
        toast.success("Saved to collections");
      }
    } catch (err) {
      setFavorites((prev) => ({ ...prev, [id]: previousFavState }));
      toast.error("Failed to update saved item. Please try again.");
    }
  };

  useEffect(() => {
    // If user explicitly clicked Clear All, keep history cleared
    try {
      if (localStorage.getItem("eduprova_browsing_history_cleared") === "true") {
        setItems([]);
        setIsCleared(true);
        return;
      }
    } catch (e) {}

    const rawGigs = (gigsData as any)?.gigs || (gigsData as any)?.data || (Array.isArray(gigsData) ? gigsData : []);

    if (rawGigs && rawGigs.length > 0) {
      const formattedBackendItems: HistoryItem[] = rawGigs.map((g: any) => {
        const cover =
          g.coverImage ||
          (g.images && g.images.length > 0 ? g.images[0] : null) ||
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=500&auto=format&fit=crop&q=80";
        const priceVal =
          g.basicPackage?.price || g.startingPrice || g.pricing?.basic?.price || 0;
        const isVerified =
          g.sellerId?.freelancerVerificationStatus === "VERIFIED" ||
          g.sellerVerificationStatus === "VERIFIED";

        const sellerObj = g.sellerId || g.seller || {};
        const sellerIdVal = typeof sellerObj === "object" ? (sellerObj._id || sellerObj.id) : (g.sellerId || "");

        // Extract seller name matching GigCard standards
        let sellerNameVal = "";
        if (typeof sellerObj === "object" && sellerObj) {
          if (sellerObj.firstName || sellerObj.lastName) {
            sellerNameVal = `${sellerObj.firstName || ""} ${sellerObj.lastName || ""}`.trim();
          } else if (sellerObj.user?.firstName || sellerObj.user?.lastName) {
            sellerNameVal = `${sellerObj.user.firstName || ""} ${sellerObj.user.lastName || ""}`.trim();
          } else if (sellerObj.displayName) {
            sellerNameVal = sellerObj.displayName;
          } else if (sellerObj.name) {
            sellerNameVal = sellerObj.name;
          } else if (sellerObj.username) {
            sellerNameVal = sellerObj.username;
          }
        }
        if (!sellerNameVal) {
          sellerNameVal = g.sellerName || g.freelancerName || "FreelanceHub Specialist";
        }

        // Extract seller avatar with fallbacks
        let sellerAvatarVal = "";
        if (typeof sellerObj === "object" && sellerObj) {
          sellerAvatarVal =
            sellerObj.avatar ||
            sellerObj.image ||
            sellerObj.profilePicture ||
            sellerObj.user?.profilePicture ||
            sellerObj.user?.avatar ||
            "";
        }
        if (!sellerAvatarVal) {
          sellerAvatarVal = g.sellerAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80";
        }

        return {
          id: g._id || g.id,
          title: g.title || "Professional Freelance Service",
          image: cover,
          badge: isVerified ? "Vetted Pro" : g.level ? g.level.replace("_", " ") : null,
          price: priceVal,
          slug: g._id || g.id,
          sellerId: sellerIdVal,
          sellerName: sellerNameVal,
          sellerAvatar: sellerAvatarVal,
        };
      });

      // Check if user has explicit stored browsing history in localStorage
      try {
        const stored = localStorage.getItem("eduprova_browsing_history");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const storedIds = new Set(
              parsed.map((item: any) => (typeof item === "string" ? item : item.id))
            );
            const matchedBackend = formattedBackendItems.filter((item) =>
              storedIds.has(item.id)
            );

            if (matchedBackend.length > 0) {
              setItems(matchedBackend);
              return;
            }
          }
        }
      } catch (e) {}

      // Fallback to live backend items
      setItems(formattedBackendItems);
    }
  }, [gigsData]);

  const handleScroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = direction === "left" ? -480 : 480;
    scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  const handleClearAll = () => {
    setItems([]);
    setIsCleared(true);
    try {
      localStorage.setItem("eduprova_browsing_history_cleared", "true");
      localStorage.removeItem("eduprova_browsing_history");
    } catch (e) {}
  };

  if (isCleared || (!isLoading && items.length === 0)) return null;

  return (
    <section className="mt-24 sm:mt-32 pt-12 sm:pt-16 border-t border-slate-200/80 dark:border-zinc-800 w-full select-none">
      {/* Header Row */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">
          Your Browsing History
        </h2>

        <div className="flex items-center gap-4">
          <button
            onClick={handleClearAll}
            className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            Clear All
          </button>

          <span className="text-slate-300 dark:text-zinc-700">|</span>

          <button
            onClick={() => handleScroll("left")}
            className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand-primary dark:text-zinc-300 dark:hover:text-brand-primary-light transition-colors cursor-pointer"
          >
            See All
          </button>

          <div className="flex items-center gap-1.5 ml-2">
            <button
              onClick={() => handleScroll("left")}
              aria-label="Scroll left"
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => handleScroll("right")}
              aria-label="Scroll right"
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
        </div>
      ) : (
        /* Horizontal Carousel Container */
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth pb-3 pt-1"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {items.map((item) => {
            const isFav = !!favorites[item.id];
            return (
              <div
                key={item.id}
                onClick={() => router.push(`/service/${item.id}`)}
                className="w-64 sm:w-72 md:w-76 shrink-0 group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail Container */}
                  <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-800">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      onClick={(e) => toggleFavorite(item.id, e)}
                      aria-label="Save to favorites"
                      className={`group/bm absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs transition-all duration-200 z-20 cursor-pointer shadow-2xs ${
                        isFav
                          ? "opacity-100 bg-brand-primary text-white border border-brand-primary hover:bg-brand-primary-hover"
                          : "opacity-0 group-hover:opacity-100 bg-black/30 text-white/90 border border-white/20 hover:bg-brand-primary hover:text-white hover:scale-105"
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 transition-colors ${isFav ? "fill-white text-white" : "text-white"}`}
                        strokeWidth={2}
                      />
                    </button>
                  </div>

                  {/* Title & Info */}
                  <div className="mt-2.5 px-1 sm:px-1.5">
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-zinc-200 line-clamp-2 group-hover:text-brand-primary dark:group-hover:text-brand-primary-light transition-colors leading-snug">
                      {item.title}
                    </p>
                  </div>
                </div>

                {/* Bottom Row: Price on Left, Seller Profile on Right with Horizontal Padding */}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-zinc-800/80 pt-2.5 px-2.5 sm:px-3">
                  {/* Price on LEFT side */}
                  {item.price && item.price > 0 ? (
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 font-mono">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                      ₹0
                    </span>
                  )}

                  {/* Seller Profile Link on RIGHT side */}
                  <Link
                    href={item.sellerId ? `/profile/seller/${item.sellerId}` : `/service/${item.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 min-w-0 hover:opacity-80 transition-opacity group/seller"
                    title={`View ${item.sellerName || "seller"}'s profile`}
                  >
                    <img
                      src={item.sellerAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"}
                      alt={item.sellerName || "Seller"}
                      className="w-5 h-5 rounded-full object-cover shrink-0 border border-slate-200 dark:border-zinc-700"
                    />
                    <span className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-zinc-400 truncate group-hover/seller:text-brand-primary dark:group-hover/seller:text-brand-primary-light">
                      {item.sellerName || "Seller"}
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
