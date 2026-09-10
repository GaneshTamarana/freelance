"use client";
import React from "react";
import Link from "next/link";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

const FOOTER_SECTIONS = [
  {
    title: "Categories",
    links: [
      { label: "Programming & Tech", href: "/category/programming-tech" },
      { label: "Graphics & Design", href: "/category/graphics-design" },
      { label: "AI Services", href: "/category/ai-services" },
      { label: "Digital Marketing", href: "/category/digital-marketing" },
      { label: "Video & Animation", href: "/category/video-animation" },
    ],
  },
  {
    title: "For Clients",
    links: [
      { label: "Find Freelancers", href: "/browse-freelancers" },
      { label: "Post a Project", href: "/login?callbackUrl=/client/post-job" },
      { label: "Manage Projects", href: "/client/projects" },
      { label: "Orders & Workroom", href: "/client/orders" },
      { label: "Escrow & Payments", href: "/client/payments" },
    ],
  },
  {
    title: "For Freelancers",
    links: [
      { label: "Freelancer Hub & Earnings", href: "/#for-freelancers" },
      { label: "Browse Projects", href: "/seller/marketplace" },
      { label: "Proposals & Analytics", href: "/seller/analytics" },
      { label: "Manage Gigs", href: "/seller/gigs" },
      { label: "Earnings & Payouts", href: "/seller/earnings" },
    ],
  },
  {
    title: "Support & Trust",
    links: [
      { label: "Help Center", href: "/support" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Escrow Protection", href: "/escrow-agreement" },
      { label: "Cookie Policy", href: "/cookies" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-white dark:bg-zinc-950 border-t border-slate-200 dark:border-zinc-800 pt-12 sm:pt-14 lg:pt-16 font-plus-jakarta">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-16">

        {/* Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12 mb-10 sm:mb-14">

          {/* Brand Block (col-span-4) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                EduProva <span className="text-blue-600">Freelance</span>
              </span>
            </div>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 leading-relaxed max-w-[320px]">
              The premium freelance marketplace with AI project scoping, live collaborative workrooms, and guaranteed milestone escrow protection.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-zinc-900 border border-blue-100 dark:border-zinc-800 text-blue-700 dark:text-blue-400 text-caption font-semibold w-fit mt-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>100% Escrow Protected Milestones</span>
            </div>
          </div>

          {/* Navigation Columns (col-span-8) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
            {FOOTER_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-3.5">
                <div className="text-overline font-bold text-slate-900 dark:text-zinc-100">{section.title}</div>
                <ul className="flex flex-col gap-2.5">
                  {section.links.map((link) => {
                    const isLegal = link.href.startsWith("/terms") || link.href.startsWith("/privacy") || link.href.startsWith("/escrow-agreement") || link.href.startsWith("/cookies");
                    return (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          target={isLegal ? "_blank" : undefined}
                          rel={isLegal ? "noopener noreferrer" : undefined}
                          className="text-caption font-medium text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors leading-tight block"
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-100 dark:border-zinc-800 py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <span className="text-caption text-slate-500 dark:text-zinc-500">
            © {new Date().getFullYear()} EduProva Freelance Inc. All rights reserved.
          </span>
          <div className="flex flex-wrap justify-center sm:justify-end gap-5 sm:gap-7">
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-caption text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-caption text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href="/cookies"
              target="_blank"
              rel="noopener noreferrer"
              className="text-caption text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Cookie Preferences
            </Link>
            <Link href="/support" className="text-caption text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Platform Operational</span>
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
