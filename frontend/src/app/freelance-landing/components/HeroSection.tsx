"use client";
import Image from "next/image";
import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="relative bg-[#eaf4ff] md:bg-white overflow-hidden">

      {/* BLUE BACKGROUND CURVE — md+ only (creates the rounded right panel on desktop/tablet) */}
      <div className="absolute top-0 right-0 bottom-0 w-[42%] bg-[#eaf4ff] rounded-tl-[1000px] rounded-bl-[1000px] z-0 hidden md:block" />

      {/* Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 relative z-20 w-full">

        {/* Two-column flex row — stacks on mobile */}
        <div className="flex flex-col md:flex-row items-center md:items-stretch min-h-[480px] sm:min-h-[540px] md:h-[640px] lg:h-[680px]">

          {/* DECORATIVE SHAPES — desktop only */}
          <div className="absolute top-[15%] left-[46%] w-7 h-9 bg-[#f59e0b] rounded-tl-full rounded-br-full rotate-[15deg] z-10 hidden lg:block pointer-events-none" />
          <div className="absolute top-[58%] left-[49%] w-10 h-3 bg-[#38bdf8] rounded-full -rotate-[20deg] z-10 hidden lg:block pointer-events-none" />
          <div className="absolute bottom-[10%] left-[2%] w-6 h-8 bg-[#f59e0b] rounded-tl-full rounded-br-full -rotate-[25deg] z-10 hidden lg:block pointer-events-none" />
          <div className="absolute top-[18%] right-[10%] w-14 h-14 bg-[#0ea5e9] rounded-full z-10 hidden lg:block pointer-events-none" />
          <div className="absolute top-[48%] right-[20%] w-4 h-6 bg-[#38bdf8] rounded-tr-full rounded-bl-full rotate-[15deg] z-10 hidden lg:block pointer-events-none" />
          <div className="absolute bottom-[18%] right-[8%] w-6 h-8 bg-[#f59e0b] rounded-tr-full rounded-bl-full -rotate-[20deg] z-10 hidden lg:block pointer-events-none" />

          {/* LEFT COLUMN — text */}
          <div className="w-full md:w-[46%] flex flex-col justify-center py-14 sm:py-16 md:py-0 z-20 text-center md:text-left items-center md:items-start">

            <h1 className="text-[32px] sm:text-[40px] md:text-[42px] lg:text-[46px] xl:text-[54px] leading-[1.08] font-bold text-[#111827] tracking-tight mb-5 sm:mb-6">
              <span className="block">
                Find the right expert. <span className="text-[#60a5fa]">Pay</span>
              </span>
              <span className="block">
                <span className="text-[#93c5fd]">only when</span> you&apos;re satisfied.
              </span>
            </h1>

            <p className="text-[14px] sm:text-[15px] text-slate-500 max-w-[420px] mb-8 sm:mb-10 leading-[1.65]">
              FreelanceHub connects businesses with pre-vetted freelancers in design, development, writing, and marketing. Post a project for free — your payment stays in escrow until you approve the work.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center md:justify-start gap-3 mb-10 sm:mb-14 relative z-30 w-full sm:w-auto">
              <Link
                href="/login?callbackUrl=/client/post-job"
                className="w-full sm:w-auto h-11 px-5 bg-[#0052ff] hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center text-[15px] cursor-pointer whitespace-nowrap shadow-sm hover:shadow-md"
              >
                Post a project — it&apos;s free &rarr;
              </Link>
              <Link
                href="/browse-freelancers"
                className="w-full sm:w-auto h-11 px-5 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-xl border border-slate-300 transition-colors text-[15px] cursor-pointer flex items-center justify-center whitespace-nowrap shadow-2xs hover:border-slate-400"
              >
                Browse freelancers
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-5 sm:gap-8 text-[11px] sm:text-[12px] font-medium text-slate-400 tracking-wide">
              <span>Avg. first proposal</span>
              <span>Client satisfaction</span>
              <span>Projects completed</span>
            </div>
          </div>

          {/* RIGHT COLUMN — image, HIDDEN on mobile only, VISIBLE on md+ */}
          <div className="hidden md:flex w-full md:w-[54%] absolute right-0 bottom-0 h-full pointer-events-none justify-end items-end pr-20 lg:pr-42 z-20">
            <Image
              src="/freelance/hero.png?v=2"
              alt="Freelance expert"
              width={900}
              height={900}
              className="object-contain object-bottom w-auto h-[85%] origin-bottom"
              priority
              unoptimized
            />
          </div>

        </div>
      </div>
    </section>
  );
}
