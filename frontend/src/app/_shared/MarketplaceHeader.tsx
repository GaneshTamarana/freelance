"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search, Bell, Mail, Menu, X, ArrowLeft, ChevronDown, Grid3x3, MessageSquareMore, User, UserPlus, Repeat2,
  Code2, PenTool, Bot, Edit3, Megaphone, Briefcase, Clapperboard, Wallet, Headphones, Music,
  Database, ShieldCheck, Cloud, Smartphone, Globe, Gamepad2, Building2, Scale, Users, GraduationCap,
  Camera, HeartHandshake, TrendingUp, Cpu, Sparkles, ChevronRight
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { AnimatePresence } from "framer-motion";
import HeaderAvatarSidebar from "./HeaderAvatarSidebar";
import SearchDropdown from "./components/navigation/SearchDropdown";
import NotificationDrawer from "./components/navigation/NotificationDrawer";
import { useNotifications } from "@/hooks/freelance/useNotifications";
import TwoPanelCategoryExplorer from "./components/category/TwoPanelCategoryExplorer";

const CATEGORY_MAP = [
  { name: "Programming & Tech", slug: "programming-tech", desc: "Web, Software & Coding", icon: Code2 },
  { name: "Graphics & Design", slug: "graphics-design", desc: "UI/UX, Logos & Art", icon: PenTool },
  { name: "AI Services", slug: "ai-services", desc: "LLMs, Prompts & ML", icon: Bot },
  { name: "Writing & Translation", slug: "writing-translation", desc: "Articles, Copy & Translation", icon: Edit3 },
  { name: "Digital Marketing", slug: "digital-marketing", desc: "SEO, Social & Ads", icon: Megaphone },
  { name: "Business", slug: "business", desc: "Strategy & Operations", icon: Briefcase },
  { name: "Video & Animation", slug: "video-animation", desc: "Editing, VFX & Motion", icon: Clapperboard },
  { name: "Finance & Accounting", slug: "finance", desc: "Bookkeeping & Tax", icon: Wallet },
  { name: "Consulting", slug: "consulting", desc: "Career & Tech Advisory", icon: Headphones },
  { name: "Music & Audio", slug: "music-audio", desc: "Voiceover & Production", icon: Music },
  { name: "Data & Analytics", slug: "data-analytics", desc: "BI, Dashboards & SQL", icon: Database },
  { name: "Cybersecurity & IT", slug: "cybersecurity-it", desc: "Audits & Sec Operations", icon: ShieldCheck },
  { name: "Cloud & DevOps", slug: "cloud-devops", desc: "AWS, Docker & CI/CD", icon: Cloud },
  { name: "Mobile App Dev", slug: "mobile-apps", desc: "iOS, Android & Flutter", icon: Smartphone },
  { name: "Web Development", slug: "web-development", desc: "React, Next.js & Node", icon: Globe },
  { name: "Game Development", slug: "game-development", desc: "Unity, Unreal & 3D", icon: Gamepad2 },
  { name: "Architecture & 3D", slug: "architecture-3d", desc: "Interior, CAD & Render", icon: Building2 },
  { name: "Legal Services", slug: "legal-services", desc: "Contracts & Compliance", icon: Scale },
  { name: "HR & Recruiting", slug: "hr-recruiting", desc: "Hiring & Talent Sourcing", icon: Users },
  { name: "Education & Tutoring", slug: "education-tutoring", desc: "STEM, Languages & Prep", icon: GraduationCap },
  { name: "Photography & Media", slug: "photography-media", desc: "Editing & Shoot Assist", icon: Camera },
  { name: "Lifestyle & Wellness", slug: "lifestyle-wellness", desc: "Fitness & Mindset", icon: HeartHandshake },
  { name: "Sales & Lead Gen", slug: "sales-lead-gen", desc: "B2B Outreach & Funnels", icon: TrendingUp },
  { name: "Engineering & CAD", slug: "engineering-cad", desc: "Hardware & PCB Design", icon: Cpu },
];

const CLIENT_SEARCH_PHRASES = [
  "Search 'Logo & Brand Identity Design'...",
  "Search 'Full-Stack Web Development'...",
  "Search 'WordPress & E-Commerce Websites'...",
  "Search 'UI/UX Dashboard & Mobile App Design'...",
  "Search 'SEO, Copywriting & Content Writing'...",
  "Search 'Video Editing & Motion Graphics'...",
  "Search for any service..."
];

interface MarketplaceHeaderProps {
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onBack?: () => void;
  title?: string;
  extraActions?: React.ReactNode;
  showSearch?: boolean;
}

export default function MarketplaceHeader({
  searchQuery = "",
  setSearchQuery,
  onSearchSubmit,
  onBack,
  title,
  extraActions,
  showSearch = true,
}: MarketplaceHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, update: updateSession } = useSession();
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCatOpen, setIsCatOpen] = useState(false);
  const [isMobileCatOpen, setIsMobileCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Typewriter placeholder animation
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [animatedPlaceholder, setAnimatedPlaceholder] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (localQuery.length > 0) return;

    const currentPhrase = CLIENT_SEARCH_PHRASES[phraseIndex];
    let timer: NodeJS.Timeout;

    if (!isDeleting) {
      if (animatedPlaceholder.length < currentPhrase.length) {
        timer = setTimeout(() => {
          setAnimatedPlaceholder(currentPhrase.slice(0, animatedPlaceholder.length + 1));
        }, 65);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 2200);
      }
    } else {
      if (animatedPlaceholder.length > 0) {
        timer = setTimeout(() => {
          setAnimatedPlaceholder(currentPhrase.slice(0, animatedPlaceholder.length - 1));
        }, 35);
      } else {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % CLIENT_SEARCH_PHRASES.length);
        timer = setTimeout(() => {}, 300);
      }
    }

    return () => clearTimeout(timer);
  }, [animatedPlaceholder, isDeleting, phraseIndex, localQuery]);

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const sessionRoles: string[] = (session?.user as any)?.roles ?? [];
  const sessionHasFreelancerRole = sessionRoles.some(
    (r: string) => r.toLowerCase() === 'freelancer' || r.toLowerCase() === 'seller'
  );

  const [isVerifiedSeller, setIsVerifiedSeller] = useState<boolean | null>(
    sessionHasFreelancerRole ? null : false
  );

  const isFreelancer = isVerifiedSeller === true;

  const handleMouseEnterCat = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsCatOpen(true);
  };

  const handleMouseLeaveCat = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      setIsCatOpen(false);
    }, 250);
  };

  // Click outside listener for Browse Categories dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Click outside listener for Mobile Menu dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Broadcast when this menu opens so other page menus can close themselves
  useEffect(() => {
    if (isCatOpen && typeof window !== "undefined") {
      window.dispatchEvent(new Event("close_all_dropdowns"));
    }
  }, [isCatOpen]);

  // On mount: sync roles + onboarding status from DB.
  // Runs once per user email change (i.e. on login/logout).
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('isFreelancer');
    }

    if (!session) {
      setIsVerifiedSeller(false);
      return;
    }

    const apiPrefix = typeof window !== 'undefined' && window.location.pathname.startsWith('/freelance') ? '/freelance' : '';
    fetch(`${apiPrefix}/api/user/sync-roles`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;

        // Sync roles and avatar/name into JWT if they drifted
        const freshRoles: string[] = data.allRoles ?? [];
        const currentRoles: string[] = (session?.user as any)?.roles ?? [];
        const rolesChanged =
          freshRoles.length !== currentRoles.length ||
          freshRoles.some((r) => !currentRoles.includes(r));

        const currentAvatar = (session?.user as any)?.avatar || session?.user?.image;
        const currentName = session?.user?.name;
        const avatarChanged = data.avatar && data.avatar !== currentAvatar;
        const nameChanged = data.name && data.name !== currentName;

        if (rolesChanged || avatarChanged || nameChanged) {
          updateSession({
            user: {
              roles: freshRoles,
              ...(avatarChanged ? { image: data.avatar, avatar: data.avatar } : {}),
              ...(nameChanged ? { name: data.name, firstName: data.firstName, lastName: data.lastName } : {}),
            }
          });
        }

        // Gate "Seller Marketplace" on FREELANCER role + seller onboarding both complete
        // data.isVerifiedSeller = hasFreelancerRole (not CLIENT) && sellerOnboardingComplete
        setIsVerifiedSeller(!!data.isVerifiedSeller);
      })
      .catch(() => {
        // On network error: fall back to false (safest default)
        setIsVerifiedSeller(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const saveToRecentSearches = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      const saved = localStorage.getItem("recent-searches");
      const current: string[] = (saved && saved.trim() && saved !== "undefined") ? JSON.parse(saved) : ["Next.js Developer", "React Native App", "UI/UX Figma Mobile"];
      const updated = [clean, ...current.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      localStorage.setItem("recent-searches", JSON.stringify(updated));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("recent_searches_updated"));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (localQuery.trim()) {
      saveToRecentSearches(localQuery);
    }
    setIsSearchFocused(false);
    if (onSearchSubmit) {
      onSearchSubmit(localQuery);
    } else {
      router.push(`/client/search?q=${encodeURIComponent(localQuery)}`);
    }
  };

  const avatarSrc = (session?.user as any)?.avatar || session?.user?.image || null;

  return (
    <>
      <header ref={headerRef} className="fixed top-0 left-0 w-full z-50 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md transition-all duration-300 font-plus-jakarta">
        <div className="max-w-[1440px] mx-auto px-2 sm:px-6 md:px-8 lg:px-10 h-14 sm:h-15 md:h-16 flex items-center justify-between gap-2 sm:gap-5">

          {/* Left: Brand Logo & Back Option */}
          <div className="flex items-center gap-1 sm:gap-4 shrink-0">
            {/* Mobile menu toggle button placed before logo */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex md:hidden p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg text-slate-700 dark:text-zinc-300 cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {onBack ? (
              <button
                onClick={onBack}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-slate-700 dark:text-zinc-300 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : null}

            {(() => {
              const isSellerRoute = pathname?.startsWith("/seller");
              const logoHref = isSellerRoute ? "/seller/marketplace" : (session ? "/client/marketplace" : "/");
              const badgeLabel = isSellerRoute ? "Seller" : "Client";

              return (
                <Link
                  href={logoHref}
                  onClick={() => {
                    if (typeof window !== "undefined" && window.location.pathname === logoHref) {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 shrink-0"
                >
                  <span className="text-lg sm:text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-purple-600 dark:from-brand-primary-light dark:to-purple-400 leading-none">
                    EduProva
                  </span>
                  {session && (
                    <span className="hidden sm:inline-flex items-center justify-center text-xs sm:text-sm font-semibold tracking-normal text-slate-500 dark:text-zinc-400 px-2.5 py-0.5 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-100/70 dark:bg-zinc-900 leading-none my-auto">
                      {badgeLabel}
                    </span>
                  )}
                </Link>
              );
            })()}

            {title && (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-slate-300 dark:text-zinc-700">/</span>
                <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-zinc-100 truncate max-w-[160px] sm:max-w-[260px]">
                  {title}
                </span>
              </div>
            )}
          </div>

          {/* Center: Large Marketplace Search (Desktop) */}
          {showSearch && (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-[540px] relative mx-2"
            >
            {/* Soft Ambient Background Glow */}
            <div className="absolute -inset-0.5 rounded-md bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-500 opacity-8 blur-[2px] pointer-events-none" />

            {/* Subtle Border Container */}
            <div className="relative flex items-center w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-md transition-all duration-300 shadow-2xs h-[40px] pl-3.5 pr-0 font-sans focus-within:border-blue-500/80 focus-within:ring-2 focus-within:ring-blue-500/10 overflow-hidden">
              <input
                type="text"
                placeholder={animatedPlaceholder || "Search for any service..."}
                value={localQuery}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => {
                  setLocalQuery(e.target.value);
                  setSearchQuery?.(e.target.value);
                }}
                className="w-full h-full bg-transparent border-none outline-none text-slate-900 dark:text-zinc-100 text-xs sm:text-[13px] font-medium placeholder:text-slate-400/80 pr-2"
              />
              {/* Search button on the RIGHT side with app color gradient */}
              <button
                type="submit"
                className="h-full px-4 rounded-r-md bg-gradient-to-br from-blue-100/90 via-indigo-100/80 to-purple-100/90 dark:from-blue-900/60 dark:via-indigo-900/50 dark:to-purple-900/60 hover:from-blue-200/90 hover:to-purple-200/90 flex items-center justify-center shrink-0 cursor-pointer transition-all border-l border-indigo-100/80 dark:border-zinc-800"
              >
                <Search className="w-4 h-4 text-indigo-600 dark:text-indigo-300 drop-shadow-[0_0_3px_rgba(99,102,241,0.3)]" />
              </button>
            </div>
            <SearchDropdown
              isOpen={isSearchFocused}
              onClose={() => setIsSearchFocused(false)}
              query={localQuery}
              onSelectSuggestion={(selected) => {
                setLocalQuery(selected);
                setSearchQuery?.(selected);
                if (onSearchSubmit) {
                  onSearchSubmit(selected);
                } else {
                  router.push(`/client/search?q=${encodeURIComponent(selected)}`);
                }
              }}
            />
          </form>
          )}

          {/* Right: Actions & Links (Desktop) */}
          <div className="hidden md:flex items-center gap-5 xl:gap-6 shrink-0 font-medium text-xs sm:text-sm text-slate-600 dark:text-zinc-300">

            {/* Browse Categories Dropdown */}
            <div
              ref={catRef}
              className="relative"
              onMouseEnter={handleMouseEnterCat}
              onMouseLeave={handleMouseLeaveCat}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCatOpen((prev) => !prev);
                }}
                className={`flex items-center gap-1.5 transition-colors cursor-pointer ${isCatOpen ? "text-slate-900 dark:text-zinc-100 font-bold" : "hover:text-slate-900 dark:hover:text-zinc-100"
                  }`}
              >
                Browse Categories
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${isCatOpen ? "rotate-180" : ""
                    }`}
                />
              </button>

              {/* Dropdown Panel — top-[52px] with pt-4 creates seamless hover bridge overlapping header bar */}
              {isCatOpen && (
                <div
                  onMouseEnter={handleMouseEnterCat}
                  onMouseLeave={handleMouseLeaveCat}
                  className="fixed top-[52px] left-1/2 -translate-x-1/2 pt-4 w-full max-w-[1440px] px-2 sm:px-6 md:px-8 lg:px-10 z-50"
                >
                  <TwoPanelCategoryExplorer onClose={() => setIsCatOpen(false)} />
                </div>
              )}
            </div>

            {session ? (
              <>
                {(() => {
                  const isProjectsActive = pathname?.startsWith("/client/projects");
                  const isOrdersActive = pathname?.startsWith("/client/orders");

                  return (
                    <>
                      <Link
                        href="/client/projects"
                        className={`transition-all py-1 relative ${
                          isProjectsActive
                            ? "text-brand-primary dark:text-brand-primary-light font-semibold after:absolute after:-bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-[26px] after:h-[2px] after:bg-brand-primary dark:after:bg-brand-primary-light after:rounded-full"
                            : "text-slate-600 dark:text-zinc-400 font-medium hover:text-brand-primary dark:hover:text-brand-primary-light"
                        }`}
                      >
                        Projects
                      </Link>

                      <Link
                        href="/client/orders"
                        className={`transition-all py-1 relative ${
                          isOrdersActive
                            ? "text-brand-primary dark:text-brand-primary-light font-semibold after:absolute after:-bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-[26px] after:h-[2px] after:bg-brand-primary dark:after:bg-brand-primary-light after:rounded-full"
                            : "text-slate-600 dark:text-zinc-400 font-medium hover:text-brand-primary dark:hover:text-brand-primary-light"
                        }`}
                      >
                        Orders
                      </Link>
                    </>
                  );
                })()}

                {isVerifiedSeller === null ? (
                  <div className="h-4 w-20 bg-slate-100 dark:bg-zinc-800 animate-pulse rounded"></div>
                ) : isFreelancer ? (
                  <Link
                    href="/seller/marketplace"
                    title="Switch to Seller Workspace"
                    className="flex items-center gap-1.5 text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors font-semibold"
                  >
                    <Repeat2 className="w-3.5 h-3.5" />
                    <span>Seller</span>
                  </Link>
                ) : (
                  <Link
                    href={session ? "/onboarding?role=freelancer" : "/login?callbackUrl=/onboarding?role=freelancer"}
                    title="Create Seller Profile"
                    className="flex items-center gap-1.5 text-brand-primary dark:text-brand-primary-light hover:text-brand-primary-hover transition-colors font-semibold"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Become Seller</span>
                  </Link>
                )}

                {/* Notifications & Mail Icons */}
                <div className="flex items-center gap-3 border-l border-slate-200 dark:border-zinc-800 pl-6">
                  <Link
                    href="/client/messages"
                    className="p-1.5 text-slate-400 hover:text-slate-750 dark:hover:text-zinc-200 rounded-full transition-all active:scale-95 relative flex items-center justify-center"
                  >
                    <Mail className="w-4.5 h-4.5" />
                  </Link>

                  <button
                    onClick={() => setIsNotificationsOpen(true)}
                    className="p-1.5 text-slate-400 hover:text-slate-750 dark:hover:text-zinc-200 rounded-full transition-all active:scale-95 relative"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-4 h-4 bg-brand-primary text-[8.5px] font-black uppercase text-white px-1 flex items-center justify-center rounded-full border border-white dark:border-zinc-950 leading-none shadow-sm animate-pulse">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                </div>

                {extraActions}

                {/* Profile Dropdown */}
                <div className="scale-[1.02] ml-2">
                  <HeaderAvatarSidebar avatarSrc={avatarSrc} align="right" size={10} mode="client" />
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4 ml-auto">
                <Link
                  href="/escrow-agreement"
                  className="text-slate-600 dark:text-zinc-300 hover:text-brand-primary dark:hover:text-brand-primary-light font-medium transition-colors"
                >
                  Escrow Protection
                </Link>
                <Link
                  href="/support"
                  className="text-slate-600 dark:text-zinc-300 hover:text-brand-primary dark:hover:text-brand-primary-light font-medium transition-colors"
                >
                  Support
                </Link>
                <Link
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                  }}
                  className="bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold py-2.5 px-5 rounded-2xl transition-colors whitespace-nowrap shadow-xs ml-1"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>

          {/* Mobile: Notification bell & Profile dropdown */}
          <div className="flex md:hidden items-center gap-2">
            {session ? (
              <>
                <Link
                  href="/client/messages"
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 rounded-full transition-all active:scale-95 relative cursor-pointer flex items-center justify-center"
                >
                  <Mail className="w-4.5 h-4.5" />
                </Link>

                <button
                  onClick={() => setIsNotificationsOpen(true)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 rounded-full transition-all active:scale-95 relative cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-4 h-4 bg-brand-primary text-[8.5px] font-black uppercase text-white px-1 flex items-center justify-center rounded-full border border-white dark:border-zinc-950 leading-none shadow-sm">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                <div className="scale-95">
                  <HeaderAvatarSidebar avatarSrc={avatarSrc} align="right" size={9} mode="client" />
                </div>
              </>
            ) : (
              <Link
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                }}
                className="bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold py-2 px-4 rounded-xl transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Menu Dropdown Panel */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-4 space-y-4 shadow-lg animate-fade-in">
            {/* Mobile Search */}
            {showSearch && (
              <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden h-9 px-3">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder={animatedPlaceholder || "Search services..."}
                  value={localQuery}
                  onChange={(e) => {
                    setLocalQuery(e.target.value);
                    setSearchQuery?.(e.target.value);
                  }}
                  className="w-full h-full pl-2 bg-transparent border-none outline-none text-slate-900 dark:text-zinc-100 text-xs font-semibold"
                />
              </form>
            )}

            {/* Mobile Links */}
            <div className="flex flex-col gap-3 font-semibold text-sm text-slate-700 dark:text-zinc-300 px-1 pb-2">

              {/* Browse Categories Accordion (Mobile) */}
              <div>
                <button
                  onClick={() => setIsMobileCatOpen(!isMobileCatOpen)}
                  className="flex items-center justify-between w-full text-slate-700 dark:text-zinc-300 hover:text-brand-primary transition-colors py-0.5"
                >
                  <span>Browse Categories</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${isMobileCatOpen ? "rotate-180 text-brand-primary" : ""
                      }`}
                  />
                </button>
                {isMobileCatOpen && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-zinc-800">
                    <TwoPanelCategoryExplorer
                      onClose={() => {
                        setIsMobileMenuOpen(false);
                        setIsMobileCatOpen(false);
                      }}
                    />
                  </div>
                )}
              </div>

              {session ? (
                <>
                  <Link
                    href="/client/projects"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`transition-colors font-semibold ${
                      pathname?.startsWith("/client/projects") ? "text-brand-primary dark:text-brand-primary-light font-bold" : "hover:text-brand-primary"
                    }`}
                  >
                    Projects
                  </Link>
                  {isVerifiedSeller === null ? (
                    <div className="h-4 w-32 bg-slate-100 dark:bg-zinc-800 animate-pulse rounded my-1"></div>
                  ) : isFreelancer ? (
                    <Link
                      href="/seller/marketplace"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-brand-primary dark:text-brand-primary-light font-semibold transition-colors"
                    >
                      Seller Marketplace
                    </Link>
                  ) : (
                    <Link
                      href={session ? "/onboarding?role=freelancer" : "/login?callbackUrl=/onboarding?role=freelancer"}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-brand-primary dark:text-brand-primary-light font-semibold transition-colors"
                    >
                      Become Seller
                    </Link>
                  )}
                  <Link
                    href="/client/orders"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`transition-colors font-semibold ${
                      pathname?.startsWith("/client/orders") ? "text-brand-primary dark:text-brand-primary-light font-bold" : "hover:text-brand-primary"
                    }`}
                  >
                    Orders
                  </Link>
                  <Link
                    href="/client/messages"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`transition-colors font-semibold ${
                      pathname?.startsWith("/client/messages") ? "text-brand-primary dark:text-brand-primary-light font-bold" : "hover:text-brand-primary"
                    }`}
                  >
                    Messages
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/escrow-agreement"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="hover:text-brand-primary transition-colors"
                  >
                    Escrow Protection
                  </Link>
                  <Link
                    href="/support"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="hover:text-brand-primary transition-colors"
                  >
                    Support &amp; Help
                  </Link>
                </>
              )}
            </div>
          </div>
        )}

      </header>

      <AnimatePresence>
        {isNotificationsOpen && (
          <NotificationDrawer
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            notifications={notifications}
            unreadCount={unreadCount}
            markAsRead={markAsRead}
            markAllAsRead={markAllAsRead}
            deleteNotification={deleteNotification}
          />
        )}
      </AnimatePresence>
    </>
  );
}
