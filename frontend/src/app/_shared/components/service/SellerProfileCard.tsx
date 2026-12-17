"use client";

import React from "react";
import { Star, MessageSquare, ShieldCheck, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";

interface SellerProfileCardProps {
  sellerId: string;
  avatar?: string;
  firstName: string;
  lastName: string;
  level?: string;
  rating?: number;
  reviewCount?: number;
  bio?: string;
  skills?: string[];
  location?: string;
  responseTime?: string;
}

export default function SellerProfileCard({
  sellerId,
  avatar,
  firstName,
  lastName,
  level = "New Seller",
  rating = 0.0,
  reviewCount = 0,
  bio = "FreelanceHub verified talent pool expert.",
  skills = [],
  location = "India",
  responseTime = "1 hour"
}: SellerProfileCardProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const handleContact = async () => {
    if (!session) {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    try {
      // 1. Initialize or find existing direct message channel
      const res = await apiClient.post("/channels/direct", { participantId: sellerId });
      if (res.data?._id) {
        router.push(`/seller/messages/${res.data._id}`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not initiate message channel");
    }
  };

  const name = `${firstName} ${lastName}`;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm select-none font-plus-jakarta">
      <div className="flex flex-col sm:flex-row gap-6 items-start">
        {/* Avatar */}
        <img
          src={avatar || "https://placehold.co/120x120"}
          alt={name}
          className="w-16 h-16 rounded-full object-cover border border-slate-100 dark:border-zinc-850 shrink-0"
        />

        <div className="flex-1 min-w-0 space-y-3 w-full">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-150 truncate">
                {name}
              </h4>
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>
            
            <p className="text-xs font-bold text-slate-400 dark:text-zinc-500 mt-1 uppercase tracking-wide">
              {level}
            </p>
          </div>

          {/* Rating */}
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-300">
            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            <span>{rating > 0 ? rating.toFixed(1) : "0.0"}</span>
            <span className="text-slate-400 font-semibold">({reviewCount} reviews)</span>
          </div>

          {/* Meta Specifications */}
          <div className="grid grid-cols-2 gap-4 text-xs font-bold text-slate-500 dark:text-zinc-400 border-t border-slate-100 dark:border-zinc-800 pt-3">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest leading-none block">From</span>
              <span className="text-slate-800 dark:text-zinc-200 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" /> {location}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest leading-none block">Response Time</span>
              <span className="text-slate-800 dark:text-zinc-200">{responseTime}</span>
            </div>
          </div>

          {/* Bio text */}
          <p className="text-slate-500 dark:text-zinc-400 text-xs sm:text-[13px] font-medium leading-relaxed pt-2 border-t border-slate-100 dark:border-zinc-800/80">
            {bio}
          </p>

          {/* Action Trigger */}
          <button
            onClick={handleContact}
            className="w-full flex items-center justify-center gap-2 border border-slate-200 hover:border-blue-600 dark:border-zinc-850 hover:bg-slate-50 dark:hover:bg-zinc-850/50 text-xs sm:text-[13px] font-bold text-slate-700 dark:text-zinc-250 py-3 rounded-2xl transition-all duration-300 active:scale-[0.98] cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Contact Me</span>
          </button>
        </div>
      </div>
    </div>
  );
}
