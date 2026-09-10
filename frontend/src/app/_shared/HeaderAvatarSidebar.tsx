"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
    User, Briefcase, Wallet, Bookmark, Settings, LogOut,
    MessageSquare, Repeat2, UserPlus, Pencil, CheckCircle2, ChevronRight,
    HelpCircle, CreditCard, FileText
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useOnboardingStatus, useMyProfile } from "@/hooks/freelance/useSellerProfile";
import { useOrders, useSellerAnalytics } from "@/hooks/freelance/useOrders";
import { useContracts } from "@/hooks/freelance/useContracts";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { freelanceApi } from "@/lib/freelance-api";

interface HeaderAvatarSidebarProps {
    avatarSrc?: string;
    isOnline?: boolean;
    align?: "left" | "right";
    size?: number;
    mode?: "seller" | "client";
}

export default function HeaderAvatarSidebar({
    avatarSrc,
    isOnline = true,
    align = "right",
    size,
    mode
}: HeaderAvatarSidebarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const viewParam = searchParams?.get("view");
    const { data: session } = useSession();

    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const isSeller = useMemo(() => {
        if (mode) return mode === "seller";
        if (pathname.startsWith("/seller")) return true;
        if (pathname.startsWith("/client")) return false;
        if (viewParam === "seller") return true;
        if (viewParam === "client") return false;

        const roles = ((session?.user as any)?.roles || []).map((r: string) => String(r).toLowerCase());
        const hasSeller = roles.includes("seller") || roles.includes("freelancer");
        const hasClient = roles.includes("client");

        if (hasSeller && !hasClient) return true;
        if (hasClient && !hasSeller) return false;
        return hasSeller;
    }, [mode, pathname, viewParam, session]);

    // Close on click outside or Escape key press
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const { data: onboardingData } = useOnboardingStatus();
    const { data: myProfile } = useMyProfile();
    const { data: liveUser } = useQuery({
        queryKey: ['user-profile'],
        queryFn: async () => {
            const res = await apiClient.get('/users/profile');
            return res.data;
        },
        staleTime: 5 * 60 * 1000,
        enabled: !!session,
    });
    const { data: myClientProfile } = useQuery({
        queryKey: ['client-profile-me'],
        queryFn: () => freelanceApi.getMyClientProfile().catch(() => null),
        staleTime: 5 * 60 * 1000,
        enabled: !!session && !isSeller,
    });

    const roleForOrders = isSeller ? 'seller' : 'client';
    const contractRole = isSeller ? 'freelancer' : 'client';
    const { data: myOrdersData } = useOrders(roleForOrders, { enabled: !!session && isOpen });
    const { data: contractsData } = useContracts(contractRole, { enabled: !!session && isOpen });
    const { data: sellerAnalytics } = useSellerAnalytics({ enabled: !!session && isSeller && isOpen });

    const rawOrders = myOrdersData?.data || myOrdersData || [];
    const ordersList = Array.isArray(rawOrders) ? rawOrders : [];
    const rawContracts = contractsData?.data || contractsData || [];
    const contractsList = Array.isArray(rawContracts) ? rawContracts : [];

    const activeContractsFromContracts = contractsList.filter((c: any) => {
        const s = String(c.status || '').toUpperCase();
        return s === 'ACTIVE' || s === 'IN_PROGRESS' || s === 'STARTED';
    }).length;

    const activeContractsFromOrders = ordersList.filter((o: any) =>
        ['in_progress', 'active', 'accepted', 'in_revision', 'delivered'].includes(String(o.status || '').toLowerCase())
    ).length;

    // Collectively sync active contracts for this particular account
    const activeContractsCount = contractsList.length > 0
        ? activeContractsFromContracts
        : activeContractsFromOrders;

    const escrowAmount = sellerAnalytics?.pendingEscrow ?? sellerAnalytics?.totalEarnings ?? (myProfile?.totalEarnings || 0);

    const navigate = (path: string) => {
        setIsOpen(false);
        if (typeof window !== 'undefined' && window.location.pathname === path) {
            window.location.href = path;
        } else {
            router.push(path);
        }
    };

    const sessionRoles: string[] = (session?.user as any)?.roles ?? [];
    const normalizedRoles = sessionRoles.map((r: string) => r.toLowerCase());

    const hasFreelancerInDb = normalizedRoles.includes("freelancer") || normalizedRoles.includes("seller");
    const sellerOnboardingData = onboardingData?.data || onboardingData;
    const sellerOnboardingComplete = !!(sellerOnboardingData?.onboarding?.profileComplete || sellerOnboardingData?.profileComplete);
    const isFreelancer = hasFreelancerInDb && sellerOnboardingComplete;

    const hasClient = normalizedRoles.includes("client");
    const hasAnyRole = isFreelancer || hasClient;

    const handleToggleMode = () => {
        setIsOpen(false);
        if (isSeller) {
            if (hasClient) {
                router.push("/client/marketplace");
            } else {
                router.push("/onboarding");
            }
        } else {
            if (isFreelancer) {
                router.push("/seller/marketplace");
            } else {
                router.push("/onboarding");
            }
        }
    };

    let topBannerBtnTitle = "";
    let topBannerBtnAction = () => {};
    let topBannerBtnIcon = <UserPlus size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;

    if (!hasAnyRole) {
        topBannerBtnTitle = "Complete Onboarding";
        topBannerBtnAction = () => navigate("/onboarding");
        topBannerBtnIcon = <UserPlus size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;
    } else if (isSeller) {
        if (hasClient) {
            topBannerBtnTitle = "Switch to Buyer";
            topBannerBtnAction = handleToggleMode;
            topBannerBtnIcon = <Repeat2 size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;
        } else {
            topBannerBtnTitle = "Create Buyer Profile";
            topBannerBtnAction = () => navigate("/onboarding?role=client");
            topBannerBtnIcon = <UserPlus size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;
        }
    } else {
        if (isFreelancer) {
            topBannerBtnTitle = "Switch to Seller";
            topBannerBtnAction = handleToggleMode;
            topBannerBtnIcon = <Repeat2 size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;
        } else {
            topBannerBtnTitle = "Create Seller Profile";
            topBannerBtnAction = () => navigate("/onboarding?role=freelancer");
            topBannerBtnIcon = <UserPlus size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />;
        }
    }

    const sessionFirstName = (session?.user as any)?.firstName;
    const sessionLastName = (session?.user as any)?.lastName;
    const sessionFullName = sessionFirstName || sessionLastName ? `${sessionFirstName || ''} ${sessionLastName || ''}`.trim() : null;
    const rawName = session?.user?.name || sessionFullName || (liveUser ? `${liveUser.firstName || ''} ${liveUser.lastName || ''}`.trim() : "") || "User";
    const cleanedName = rawName.replace(/\s+User$/i, "").trim() || rawName;
    const clientCompanyName = myClientProfile?.clientProfile?.companyName;
    const displayName = (!isSeller && clientCompanyName)
        ? clientCompanyName
        : cleanedName
            .split(" ")
            .filter(Boolean)
            .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
    const nameInitials = displayName.split(" ").filter(Boolean).map((n: string) => n[0]).slice(0, 2).join("").toUpperCase();
    const finalAvatar = isSeller
        ? (myProfile?.avatar || liveUser?.avatar || avatarSrc || (session?.user as any)?.avatar || session?.user?.image || "")
        : (myClientProfile?.clientProfile?.companyLogo || liveUser?.avatar || avatarSrc || (session?.user as any)?.avatar || session?.user?.image || "");
    const avatarPx = size ? size * 4 : 40;

    // Calculate real-time dynamic profile completion percentage
    const completionPercentage = (() => {
        if (isSeller) {
            const seller = myProfile as any;
            if (typeof seller?.profileCompletion === 'number' && seller.profileCompletion > 0) {
                return Math.min(100, Math.max(10, seller.profileCompletion));
            }
            let score = 0;
            if (myProfile?.professionalTitle || seller?.professionalRole || seller?.title) score += 20;
            if (myProfile?.bio && myProfile.bio.length >= 15) score += 20;
            if (Array.isArray(myProfile?.skills) && myProfile.skills.length > 0) score += 20;
            if (myProfile?.hourlyRate || seller?.startingPrice) score += 20;
            if (finalAvatar) score += 20;
            return score > 0 ? score : 60;
        } else {
            const clientData = myClientProfile?.clientProfile || myClientProfile?.data?.clientProfile || myClientProfile;
            let score = 0;
            if (clientData?.companyName || session?.user?.name || liveUser?.name) score += 20;
            if (clientData?.companyLogo || finalAvatar) score += 20;
            if (clientData?.industry || clientData?.description || clientData?.bio) score += 20;
            if (clientData?.preferredBudget || clientData?.budgetRange || clientData?.workingPreferences) score += 20;
            if (clientData?.preferredSkills?.length || clientData?.preferredFreelancerLevel || clientData?.hiringPreferences) score += 20;
            return score > 0 ? score : 80;
        }
    })();

    const handleAvatarClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(prev => !prev);
    };

    return (
        <div className="relative inline-block shrink-0" ref={dropdownRef}>
            {/* ── Ambient Backdrop: isolates dropdown from background page images/content ── */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/15 backdrop-blur-[1px] transition-opacity duration-200"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* ── Avatar Trigger Button ── */}
            <button
                type="button"
                onClick={handleAvatarClick}
                className="relative group cursor-pointer select-none rounded-full outline-none block transition-transform active:scale-95"
                style={{ width: `${avatarPx}px`, height: `${avatarPx}px` }}
                aria-label="User Profile Menu"
                aria-expanded={isOpen}
            >
                {finalAvatar ? (
                    <img
                        src={finalAvatar}
                        alt={displayName}
                        className={`w-full h-full rounded-full border-2 object-cover shadow-xs transition-all ${
                            isOpen
                                ? "border-blue-600 ring-2 ring-blue-500/30"
                                : "border-transparent group-hover:border-blue-500"
                        }`}
                    />
                ) : (
                    <div
                        className={`w-full h-full rounded-full border-2 bg-indigo-50 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-indigo-600 dark:text-indigo-400 shadow-xs transition-all ${
                            isOpen
                                ? "border-blue-600 ring-2 ring-blue-500/30"
                                : "border-transparent group-hover:border-blue-500"
                        }`}
                    >
                        {nameInitials}
                    </div>
                )}
                {/* Seller mode badge indicator */}
                {isSeller && isFreelancer && (
                    <div className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-blue-600 rounded-full border-2 border-white dark:border-zinc-950 flex items-center justify-center shadow-xs">
                        <Briefcase size={7} className="text-white" />
                    </div>
                )}
            </button>

            {/* ── Spacious Floating Dropdown Card ── */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -6 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        style={{ transformOrigin: align === "left" ? "top left" : "top right" }}
                        className={`absolute ${align === "left" ? "left-0" : "right-0"} top-full mt-2.5 w-[360px] max-w-[calc(100vw-24px)] bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)] z-50 overflow-hidden font-plus-jakarta select-none text-slate-900 dark:text-zinc-100 flex flex-col`}
                    >
                        {/* 1. Header Profile Banner */}
                        <div className="p-4 bg-slate-50/90 dark:bg-zinc-850/90 border-b border-slate-200/80 dark:border-zinc-800">
                            {/* Profile Info Row */}
                            <div
                                onClick={() => navigate(isSeller ? "/seller/profile" : "/client/profile")}
                                className="flex items-center gap-3.5 cursor-pointer group/user"
                            >
                                <div className="relative shrink-0 group-hover/user:scale-105 transition-transform">
                                    <div className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center overflow-hidden shadow-xs">
                                        {finalAvatar ? (
                                            <img src={finalAvatar} alt={displayName} className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{nameInitials}</span>
                                        )}
                                    </div>
                                    {(isOnline && liveUser?.privacySettings?.showOnline !== false) && (
                                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-zinc-900 rounded-full shadow-xs" title="Active" />
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1.5">
                                        <h4 className="font-bold text-sm leading-tight text-slate-900 dark:text-zinc-100 truncate group-hover/user:text-blue-600 transition-colors">
                                            {displayName}
                                        </h4>
                                        <span className={`px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider rounded-md border shrink-0 ${
                                            isSeller
                                                ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                                                : "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800"
                                        }`}>
                                            {isSeller ? "Seller" : "Client"}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                                        {session?.user?.email || liveUser?.email || ""}
                                    </p>
                                </div>
                            </div>

                            {/* Mode Switch & Edit Profile Actions */}
                            <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-slate-200/80 dark:border-zinc-800">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        topBannerBtnAction();
                                    }}
                                    className="flex-1 h-8.5 px-3 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-750 border border-slate-200 dark:border-zinc-700 rounded-lg flex items-center justify-between text-xs font-bold text-slate-800 dark:text-zinc-200 transition-all shadow-2xs cursor-pointer group outline-none min-w-0"
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        {topBannerBtnIcon}
                                        <span className="truncate">{topBannerBtnTitle}</span>
                                    </div>
                                    <ChevronRight size={13} className="text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                                </button>

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        navigate(isSeller ? "/seller/profile" : "/client/profile/edit");
                                    }}
                                    className="shrink-0 h-8.5 px-2.5 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-750 border border-slate-200 dark:border-zinc-700 rounded-lg flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300 transition-all shadow-2xs cursor-pointer outline-none group"
                                    title="Edit Profile"
                                >
                                    <Pencil size={12} className="text-slate-500 group-hover:scale-110 transition-transform shrink-0" />
                                    <span>Edit</span>
                                    <span className={`ml-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                        completionPercentage >= 80
                                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                            : completionPercentage >= 50
                                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                                : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                                    }`}>
                                        {completionPercentage}%
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* 2. Interactive Metrics Cards */}
                        {hasAnyRole && (
                            <div className="p-3 bg-slate-50/50 dark:bg-zinc-850/40 border-b border-slate-200/80 dark:border-zinc-800 grid grid-cols-2 gap-2.5">
                                {/* Escrow Funds Card */}
                                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 flex flex-col justify-between shadow-2xs">
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                                        <Wallet size={13} className="text-emerald-500 shrink-0" />
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider">Escrow</span>
                                    </div>
                                    <div className="mt-2">
                                        <span className="text-sm font-extrabold text-slate-900 dark:text-zinc-100 block truncate">
                                            ₹{escrowAmount.toLocaleString()}
                                        </span>
                                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                                            {isSeller ? "Available for payout" : "Funded in escrow"}
                                        </span>
                                    </div>
                                </div>

                                {/* Active Contracts Card */}
                                <button
                                    type="button"
                                    onClick={() => navigate(isSeller ? "/seller/contracts" : "/client/contracts")}
                                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 flex flex-col justify-between shadow-2xs hover:border-blue-400 dark:hover:border-zinc-700 text-left transition-all cursor-pointer group outline-none"
                                >
                                    <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                                        <div className="flex items-center gap-1.5">
                                            <FileText size={13} className="text-blue-500 shrink-0" />
                                            <span className="text-[10px] font-extrabold uppercase tracking-wider">Contracts</span>
                                        </div>
                                        <ChevronRight size={12} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                                    </div>
                                    <div className="mt-2">
                                        <span className="text-sm font-extrabold text-slate-900 dark:text-zinc-100 block truncate">
                                            {activeContractsCount} {activeContractsCount === 1 ? "Contract" : "Contracts"}
                                        </span>
                                        <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 block mt-0.5">
                                            {activeContractsCount > 0 ? "Active in progress" : "No active contracts"}
                                        </span>
                                    </div>
                                </button>
                            </div>
                        )}

                        {/* 3. Navigation Links */}
                        <div className="p-2 space-y-2.5">
                            {hasAnyRole && (
                                <div className="space-y-0.5">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-3 block mb-1">
                                        Workspace
                                    </span>
                                    <DropdownItem
                                        label="View Profile"
                                        icon={<User size={15} />}
                                        onClick={() => navigate(isSeller ? "/seller/profile" : "/client/profile")}
                                        hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                    />
                                    <DropdownItem
                                        label="Saved"
                                        icon={<Bookmark size={15} />}
                                        onClick={() => navigate(isSeller ? "/seller/saved-projects" : "/client/saved")}
                                        hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                    />
                                    <DropdownItem
                                        label={isSeller ? "Billings & Earnings" : "Payments"}
                                        icon={<CreditCard size={15} />}
                                        onClick={() => navigate(isSeller ? "/seller/earnings" : "/client/payments")}
                                        hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                    />
                                    <DropdownItem
                                        label="Messages"
                                        icon={<MessageSquare size={15} />}
                                        onClick={() => navigate(isSeller ? "/seller/messages" : "/client/messages")}
                                        hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                    />
                                </div>
                            )}

                            <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-zinc-800">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-3 block mb-1">
                                    Account
                                </span>
                                <DropdownItem
                                    label="Settings"
                                    icon={<Settings size={15} />}
                                    onClick={() => navigate(isSeller ? "/seller/settings" : "/client/settings")}
                                    hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                />
                                <DropdownItem
                                    label="Help & Support"
                                    icon={<HelpCircle size={15} />}
                                    onClick={() => navigate("/support")}
                                    hoverColor={isSeller ? "group-hover:text-blue-600" : "group-hover:text-purple-600"}
                                />
                            </div>
                        </div>

                        {/* 4. Footer Utilities */}
                        <div className="px-3.5 py-2.5 border-t border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-850/70 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsOpen(false);
                                    signOut({ callbackUrl: "/login" });
                                }}
                                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-xs font-bold cursor-pointer outline-none"
                            >
                                <LogOut size={14} strokeWidth={2.2} />
                                <span>Logout</span>
                            </button>
                            <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500 select-none">
                                v1.2.4 (E2EE)
                            </span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function DropdownItem({
    label,
    icon,
    onClick,
    hoverColor = "group-hover:text-blue-600"
}: {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    hoverColor?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="w-full h-9 px-3 flex items-center justify-between rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-zinc-800 text-left cursor-pointer group outline-none"
        >
            <div className="flex items-center gap-2.5 min-w-0">
                <span className={`text-slate-400 dark:text-zinc-500 transition-colors ${hoverColor} shrink-0`}>
                    {icon}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200 group-hover:text-slate-900 dark:group-hover:text-white truncate">
                    {label}
                </span>
            </div>
            <ChevronRight size={13} className="text-slate-300 dark:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </button>
    );
}
