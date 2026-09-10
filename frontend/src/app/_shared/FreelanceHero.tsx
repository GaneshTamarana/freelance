"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Code2, PenTool, FileEdit, Video, Bot, Megaphone, Music, Briefcase } from "lucide-react";


const CATEGORIES = [
  { name: "Programming & Tech",    bg: "#EFF6FF", color: "#3B82F6", icon: Code2     },
  { name: "Graphics & Design",     bg: "#FAF5FF", color: "#A855F7", icon: PenTool   },
  { name: "Writing & Translation", bg: "#ECFDF5", color: "#10B981", icon: FileEdit  },
  { name: "Video & Animation",     bg: "#FFF1F2", color: "#F43F5E", icon: Video     },
  { name: "AI Services",           bg: "#EEF2FF", color: "#6366F1", icon: Bot       },
  { name: "Marketing",             bg: "#FFF7ED", color: "#F97316", icon: Megaphone },
  { name: "Music & Audio",         bg: "#FFFBEB", color: "#F59E0B", icon: Music     },
  { name: "Business",              bg: "#F0FDFA", color: "#14B8A6", icon: Briefcase },
];

const POPULAR_TAGS = ["UI Design", "React", "Python", "Video Editing", "AI"];

interface FreelanceHeroProps {
  onSearch?: (query: string) => void;
}

const FreelanceHero = ({ onSearch }: FreelanceHeroProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (q?: string) => {
    const query = q ?? searchQuery;
    if (onSearch) {
      onSearch(query);
    } else if (query.trim()) {
      router.push(`/client/search?q=${encodeURIComponent(query)}`);
    }
  };

  return (
    <div className="w-full hero-master-container">
      <style dangerouslySetInnerHTML={{__html: `
        /* 
         * MOBILE OVERRIDES ONLY
         * Desktop remains 100% identical to the approved pixel-perfect design. 
         */
        @media (max-width: 1023px) {
          .hero-wrapper-responsive {
            min-height: auto !important;
            padding-bottom: 40px !important;
            padding-top: 40px !important;
            display: flex !important;
            flex-direction: column !important;
          }
          .hero-blob-1, .hero-blob-2, .hero-sparkles {
            display: none !important;
          }
          .hero-left-content {
            padding-top: 0 !important;
            order: 1 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
          }
          .hero-left-column {
            width: 100% !important;
            max-width: 100% !important;
            align-items: center !important;
          }
          .hero-heading {
            text-align: center !important;
          }
          .hero-glass-card {
            position: relative !important;
            bottom: auto !important;
            left: auto !important;
            transform: none !important;
            width: calc(100% - 32px) !important;
            max-width: 100% !important;
            order: 10 !important;
            margin: 40px auto 0 auto !important;
          }
          .hero-glass-scroll {
            display: flex !important;
            flex-wrap: wrap !important;
            justify-content: center !important;
            gap: 20px 8px !important;
            padding: 20px 16px !important;
            min-width: auto !important;
          }
          .hero-glass-item {
            flex: 0 0 calc(25% - 8px) !important;
            min-width: 72px !important;
          }
          .hero-glass-item span {
            white-space: normal !important;
            font-size: 10px !important;
            line-height: 1.25 !important;
          }
          @media (max-width: 380px) {
            .hero-glass-item {
              flex: 0 0 calc(33.33% - 8px) !important;
            }
          }
          .hero-popular-tags {
            justify-content: center !important;
          }
        }
      `}} />

      {/*
       * ── HERO WRAPPER ────────────────────────────────────────────────────
       */}
      <div
        className="hero-wrapper-responsive"
        style={{
          position: "relative",
          width: "100%",
          overflow: "hidden",
          minHeight: 660,
          paddingBottom: 140,
          backgroundColor: "#F4F7FB",
        }}
      >
        {/* ── FULL HERO BACKGROUND IMAGE (Hidden on Mobile, visible on Tablet/Desktop) ── */}
        <div className="hidden md:block absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0">
          <img
            src="/freelance/clientbg1.png"
            alt="Hero Background"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              display: "block",
            }}
          />
        </div>

        {/* ── Sparkle decorators ── */}
        <div className="hero-sparkles z-10 relative">
          {[
            { top: "20%", left: "42%", size: 15, opacity: 0.65 },
            { top: "50%", left: "38%", size: 12, opacity: 0.48 },
            { top: "28%", right: "12%",  size: 10, opacity: 0.42 },
          ].map(({ top, left, right, size, opacity }, i) => (
            <svg
              key={i}
              style={{ position: "absolute", pointerEvents: "none", top, left, right, opacity }}
              width={size} height={size} viewBox="0 0 24 24" fill="none"
              stroke="#9B8FE8" strokeWidth="2.5"
            >
              <line x1="12" y1="2" x2="12" y2="22" />
              <line x1="2" y1="12" x2="22" y2="12" />
            </svg>
          ))}
        </div>


        {/* ── LEFT CONTENT ── */}
        <div
          className="hero-left-content relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10"
          style={{
            paddingTop: 56,
          }}
        >
          {/* Left content column */}
          <div className="hero-left-column" style={{ width: "48%", maxWidth: 520, display: "flex", flexDirection: "column" }}>

            {/* Heading */}
            <h1
              className="hero-heading"
              style={{
                fontSize: "clamp(36px, 4.5vw, 63px)",
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: "-0.02em",
                color: "#0D0B2B",
                margin: 0,
              }}
            >
              Find the perfect<br />
              <span style={{ color: "#5B45FF" }}>freelance expert</span><br />
              for your next<br />
              project
            </h1>

            {/* Subtitle */}
            <p
              style={{
                marginTop: 18,
                fontSize: 15.5,
                fontWeight: 400,
                color: "#64748B",
                lineHeight: 1.65,
                maxWidth: 490,
              }}
            >
              Browse 50,000+ verified professionals — from UI designers and React devs to AI engineers, video editors, and content writers.
            </p>

            {/* Post a Project Button — replaces search bar */}
            <div style={{ marginTop: 26, width: "100%" }}>
              <button
                onClick={() => router.push("/client/projects/create")}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#0066FF] hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-200 active:scale-95 cursor-pointer border-0"
              >
                <span>Post a project — it&apos;s free</span>
                <ArrowRight className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>

        {/*
         * ── FLOATING GLASS CATEGORY CARD ────────────────────────────────────
         */}
        <div
          className="hero-glass-card"
          style={{
            position: "absolute",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            width: "80%",
            maxWidth: 1320,
            zIndex: 30,
          }}
        >
          <div
            style={{
              background: "rgba(255, 255, 255, 0.22)",
              backdropFilter: "blur(28px)",
              WebkitBackdropFilter: "blur(28px)",
              borderRadius: 22,
              border: "1px solid rgba(255, 255, 255, 0.38)",
              boxShadow: [
                "0px 8px 40px rgba(91,69,255,0.07)",
                "0px 2px 8px rgba(91,69,255,0.04)",
                "inset 0px 1px 0px rgba(255,255,255,0.5)",
              ].join(", "),
              overflowX: "auto",
            }}
          >
            <div
              className="hero-glass-scroll"
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                padding: "20px 32px",
                gap: 4,
                minWidth: 620,
              }}
            >
              {CATEGORIES.map((cat, i) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={i}
                    className="hero-glass-item"
                    onClick={() =>
                      router.push(
                        `/category/${cat.name.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}`
                      )
                    }
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                      flex: 1,
                      minWidth: 76,
                      cursor: "pointer",
                      background: "none",
                      border: "none",
                      padding: 0,
                      fontFamily: "inherit",
                      transition: "transform 0.2s ease",
                    }}
                    onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
                    onMouseLeave={e => (e.currentTarget.style.transform = "translateY(0)")}
                  >
                    {/* Icon circle scaled up */}
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: "50%",
                        background: cat.bg + "CC",
                        backdropFilter: "blur(8px)",
                        WebkitBackdropFilter: "blur(8px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        border: `1px solid ${cat.color}22`,
                        boxShadow: `0 2px 8px ${cat.color}18`,
                        transition: "transform 0.2s ease",
                      }}
                    >
                      <Icon style={{ width: 22, height: 22, color: cat.color }} strokeWidth={2.1} />
                    </div>
                    {/* Single-line label scaled up */}
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "#374151",
                        textAlign: "center",
                        lineHeight: 1.3,
                        fontFamily: "inherit",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>
      {/* ── End Hero Wrapper ── */}
    </div>
  );
};

export default FreelanceHero;