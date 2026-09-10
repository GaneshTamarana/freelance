"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { IoCheckmark } from "react-icons/io5";
import apiClient from "@/lib/api-client";

export default function RoleSelection() {
  const router = useRouter();
  const { data: session, status, update: updateSession } = useSession();
  const [selectedRole, setSelectedRole] = useState<"client" | "freelancer" | null>(null);

  // Fetch live user roles directly from DB to prevent stale JWT session after role deletion
  const { data: dbUser } = useQuery({
    queryKey: ['user-profile-onboarding'],
    queryFn: async () => (await apiClient.get('/users/profile')).data,
    enabled: status === "authenticated",
    staleTime: 0,
  });

  const activeRoles: string[] = dbUser?.roles || (session?.user as any)?.roles || [];
  const hasFreelancer = activeRoles.some((r: string) => ["freelancer", "seller"].includes(r.toLowerCase()));
  const hasClient = activeRoles.some((r: string) => r.toLowerCase() === "client");

  // Sync session if live DB roles changed
  useEffect(() => {
    if (dbUser?.roles && session?.user) {
      const sessionRoles = (session.user as any).roles || [];
      if (JSON.stringify(dbUser.roles) !== JSON.stringify(sessionRoles)) {
        updateSession({
          user: { ...session.user, roles: dbUser.roles },
        });
      }
    }
  }, [dbUser, session, updateSession]);

  // Auto-select the incomplete role if logged in
  useEffect(() => {
    if (status === "authenticated") {
      if (hasFreelancer && !hasClient) {
        setSelectedRole("client");
      } else if (hasClient && !hasFreelancer) {
        setSelectedRole("freelancer");
      }
    }
  }, [status, hasFreelancer, hasClient]);

  const handleCreateAccount = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedRole === "client") {
      router.push("/onboarding/client");
    } else if (selectedRole === "freelancer") {
      router.push("/onboarding/freelancer");
    }
  };

  const handleExit = () => {
    if (status === "authenticated") {
      if (hasFreelancer) {
        router.push("/seller/marketplace");
      } else if (hasClient) {
        router.push("/client/marketplace");
      } else {
        router.push("/");
      }
    } else {
      router.push("/");
    }
  };

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8 font-plus-jakarta select-none overflow-hidden">
      {/* Top Header */}
      <div className="w-full max-w-6xl flex items-center justify-between pt-2 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md text-white">
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span className="text-heading-h4 font-extrabold tracking-tight text-slate-900 dark:text-white">
            EduProva
          </span>
        </div>

        <button
          onClick={handleExit}
          className="flex items-center gap-1.5 px-4 py-2 text-caption font-bold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-all bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl shadow-2xs hover:shadow active:scale-95 cursor-pointer outline-none"
        >
          <span>Exit</span>
        </button>
      </div>

      {/* Main Center Area */}
      <div className="w-full max-w-4xl mx-auto my-auto flex flex-col items-center">
        {/* Title & Subtitle */}
        <div className="text-center max-w-xl mx-auto mb-6 sm:mb-8">
          <h1 className="text-heading-h2 sm:text-heading-h1 font-black text-slate-900 dark:text-white tracking-tight leading-tight">
            How do you want to use EduProva?
          </h1>
          <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-2">
            Choose your role to get a tailored experience.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 px-2 sm:px-0">
          {/* CARD 1: CLIENT */}
          <div
            onClick={() => {
              if (hasClient) return;
              setSelectedRole("client");
            }}
            className={`relative rounded-3xl p-6 sm:p-7 transition-all duration-300 flex flex-col justify-between bg-white dark:bg-zinc-950 ${
              hasClient
                ? "opacity-60 cursor-not-allowed border border-slate-200/80 dark:border-zinc-800"
                : selectedRole === "client"
                ? "border-2 border-indigo-600 dark:border-indigo-500 shadow-xl shadow-indigo-500/10 -translate-y-1 cursor-pointer"
                : "border border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:shadow-md cursor-pointer"
            }`}
          >
            {/* Selected Badge or Completed Badge */}
            {hasClient ? (
              <div className="absolute top-5 right-5 bg-emerald-500 text-white text-caption px-2.5 py-1 rounded-full font-bold shadow-2xs font-mono tabular-nums">
                Completed
              </div>
            ) : selectedRole === "client" ? (
              <div className="absolute top-5 right-5 w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md animate-in zoom-in-50 duration-200">
                <IoCheckmark className="text-lg stroke-[3]" />
              </div>
            ) : null}

            <div>
              {/* Role Icon */}
              <div className="w-13 h-13 rounded-2xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-3xl mb-5 shadow-inner">
                👔
              </div>

              {/* Role Info */}
              <h2 className="text-heading-h4 sm:text-heading-h3 font-black text-slate-900 dark:text-white tracking-tight">
                I&apos;m a Client
              </h2>
              <p className="text-caption sm:text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1 mb-5">
                {hasClient ? "Your client workspace is configured" : "I want to hire talented professionals"}
              </p>

              {/* Bullet List */}
              <ul className="space-y-3 text-caption sm:text-body-sm font-semibold text-slate-700 dark:text-zinc-300">
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Post projects &amp; get proposals</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Hire vetted professionals</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Manage work &amp; milestones</span>
                </li>
              </ul>
            </div>

            {/* Action Button inside card when selected */}
            {selectedRole === "client" && !hasClient && (
              <button
                onClick={handleCreateAccount}
                className="mt-6 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 px-5 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 text-body-sm cursor-pointer animate-in fade-in slide-in-from-bottom-2 duration-200 border-0"
              >
                <span>{status === "authenticated" ? "Continue to Client Onboarding" : "Create Account"}</span>
              </button>
            )}
          </div>

          {/* CARD 2: FREELANCER */}
          <div
            onClick={() => {
              if (hasFreelancer) return;
              setSelectedRole("freelancer");
            }}
            className={`relative rounded-3xl p-6 sm:p-7 transition-all duration-300 flex flex-col justify-between bg-white dark:bg-zinc-950 ${
              hasFreelancer
                ? "opacity-60 cursor-not-allowed border border-slate-200/80 dark:border-zinc-800"
                : selectedRole === "freelancer"
                ? "border-2 border-indigo-600 dark:border-indigo-500 shadow-xl shadow-indigo-500/10 -translate-y-1 cursor-pointer"
                : "border border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:shadow-md cursor-pointer"
            }`}
          >
            {/* Selected Badge or Completed Badge */}
            {hasFreelancer ? (
              <div className="absolute top-5 right-5 bg-emerald-500 text-white text-caption px-2.5 py-1 rounded-full font-bold shadow-2xs font-mono tabular-nums">
                Completed
              </div>
            ) : selectedRole === "freelancer" ? (
              <div className="absolute top-5 right-5 w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md animate-in zoom-in-50 duration-200">
                <IoCheckmark className="text-lg stroke-[3]" />
              </div>
            ) : null}

            <div>
              {/* Role Icon */}
              <div className="w-13 h-13 rounded-2xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-3xl mb-5 shadow-inner">
                💼
              </div>

              {/* Role Info */}
              <h2 className="text-heading-h4 sm:text-heading-h3 font-black text-slate-900 dark:text-white tracking-tight">
                I&apos;m a Freelancer
              </h2>
              <p className="text-caption sm:text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1 mb-5">
                {hasFreelancer ? "Your freelancer workspace is configured" : "I want to offer my skills and find work"}
              </p>

              {/* Bullet List */}
              <ul className="space-y-3 text-caption sm:text-body-sm font-semibold text-slate-700 dark:text-zinc-300">
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Create gigs &amp; showcase skills</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Connect with top clients</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] shrink-0 font-black">
                    ✓
                  </span>
                  <span>Earn on your own terms</span>
                </li>
              </ul>
            </div>

            {/* Action Button inside card when selected */}
            {selectedRole === "freelancer" && !hasFreelancer && (
              <button
                onClick={handleCreateAccount}
                className="mt-6 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 px-5 rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 text-body-sm cursor-pointer animate-in fade-in slide-in-from-bottom-2 duration-200 border-0"
              >
                <span>{status === "authenticated" ? "Continue to Freelancer Onboarding" : "Create Account"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom helper text when unselected */}
        {!selectedRole && (
          <p className="text-slate-400 dark:text-slate-500 text-xs sm:text-sm font-semibold mt-6 tracking-wide animate-pulse">
            Select a role to continue
          </p>
        )}
      </div>

      {/* Login link footer */}
      {status !== "authenticated" && (
        <div className="pb-3 text-center text-xs sm:text-sm text-slate-500 font-medium">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-blue-600 hover:text-blue-700 transition-colors"
          >
            Sign in
          </Link>
        </div>
      )}
    </div>
  );
}
