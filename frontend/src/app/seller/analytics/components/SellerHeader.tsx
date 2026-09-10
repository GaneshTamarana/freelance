"use client";

import React from "react";
import Image from "next/image";
import { Briefcase, Star, RotateCcw, Wifi, WifiOff, Clock } from "lucide-react";

const SELLER_LEVELS: Record<string, { label: string; color: string; bg: string }> = {
    new_seller: { label: "New Seller", color: "text-gray-600", bg: "bg-gray-100" },
    level_1: { label: "Level 1", color: "text-blue-600", bg: "bg-blue-50" },
    level_2: { label: "Level 2", color: "text-indigo-600", bg: "bg-indigo-50" },
    top_rated: { label: "Top Rated", color: "text-amber-600", bg: "bg-amber-50" },
};

const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
};

const getMemberSince = (dateString?: string): string => {
    if (!dateString) return "Active today";
    const date = new Date(dateString);
    return `Since ${date.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`;
};

interface SellerHeaderProps {
    sellerProfile: any;
    session: any;
    onGoToMarketplace: () => void;
}

export function SellerHeader({ sellerProfile, session, onGoToMarketplace }: SellerHeaderProps) {
    const user = (sellerProfile?.userId as any) || {};
    const firstName = user.firstName || session?.user?.name?.split(" ")[0] || "Seller";
    const initials = (user.firstName && user.lastName)
        ? (user.firstName[0] + user.lastName[0]).toUpperCase()
        : (session?.user?.name || "S").split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();

    const levelKey = sellerProfile?.level || "new_seller";
    const level = SELLER_LEVELS[levelKey] ?? SELLER_LEVELS.new_seller;

    // TODO: Fetch real rating & repeatClient% from seller analytics endpoint
    const rating = sellerProfile?.rating ?? 4.9;
    const reviewCount = sellerProfile?.totalReviews ?? 0;
    const repeatPct = sellerProfile?.repeatClientPct ?? 31;
    const isOnline = true; // TODO: derive from presence system
    const memberSince = getMemberSince(sellerProfile?.createdAt);
    const availability = sellerProfile?.availability ?? "Available";

    const ratingFull = Math.floor(rating);
    const ratingHalf = rating - ratingFull >= 0.5;

    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8 mb-8 md:mb-10 w-full">
            {/* ── Left: Avatar + Info ── */}
            <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="relative shrink-0">
                    <div className="w-14 h-14 md:w-[68px] md:h-[68px] rounded-2xl overflow-hidden border-2 border-white shadow-md bg-gray-100 flex items-center justify-center">
                        {user.avatar ? (
                            <Image src={user.avatar} alt="Seller" width={68} height={68} className="object-cover w-full h-full" />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                                <span className="text-xl font-black text-white">{initials}</span>
                            </div>
                        )}
                    </div>
                    {/* Online dot */}
                    <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${isOnline ? "bg-emerald-400" : "bg-gray-300"}`} />
                </div>

                {/* Text info */}
                <div className="flex flex-col gap-1.5">


                    {/* Metadata row */}
                    <div className="flex items-center flex-wrap gap-2">
                        {/* Level */}
                        <span className={`flex items-center gap-1 px-2.5 py-0.5 ${level.bg} ${level.color} text-[9px] font-black uppercase tracking-widest rounded-md`}>
                            {level.label}
                        </span>
                        {/* Member Since */}
                        <span className="hidden sm:flex items-center gap-1 text-[9.5px] font-bold text-gray-400 uppercase tracking-wider">
                            <Clock size={10} /> {memberSince}
                        </span>
                        {/* Availability */}
                        <span className="hidden md:flex items-center gap-1 text-[9.5px] font-bold text-emerald-600 uppercase tracking-wider">
                            ● {availability}
                        </span>
                    </div>

                    {/* Rating + Repeat Clients */}
                    <div className="flex items-center gap-3 flex-wrap">
                        {/* Stars */}
                        <div className="flex items-center gap-1">
                            <div className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                        key={i}
                                        size={12}
                                        className={
                                            i < ratingFull
                                                ? "text-amber-400 fill-amber-400"
                                                : i === ratingFull && ratingHalf
                                                    ? "text-amber-300 fill-amber-300"
                                                    : "text-gray-200 fill-gray-200"
                                        }
                                    />
                                ))}
                            </div>
                            <span className="text-[11px] font-black text-[#0A0A0A] ml-1">{rating.toFixed(1)}</span>
                            {reviewCount > 0 && (
                                <span className="text-[10px] text-gray-400">({reviewCount})</span>
                            )}
                        </div>
                        {/* Divider */}
                        <span className="w-1 h-1 rounded-full bg-gray-200 hidden sm:block" />
                        {/* Repeat clients */}
                        <div className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-gray-500">
                            <RotateCcw size={11} className="text-indigo-400" />
                            <span>{repeatPct}% Repeat Clients</span>
                            {/* TODO: Derive repeatClientPct from analytics.repeatClients / analytics.totalClients */}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
