"use client";

import React, { useState, useEffect } from "react";
import { Github, Twitter, Linkedin, Facebook, ShieldCheck, CheckCircle2, ChevronDown, FileText, Cookie } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const CATEGORIES_LIST = [
  { name: "Programming & Tech", href: "/category/programming-tech" },
  { name: "Graphics & Design", href: "/category/graphics-design" },
  { name: "AI Services", href: "/category/ai-services" },
  { name: "Digital Marketing", href: "/category/digital-marketing" },
  { name: "Video & Animation", href: "/category/video-animation" },
  { name: "Writing & Translation", href: "/category/writing-translation" },
];

const CLIENT_LINKS = [
  { name: "Browse Talent & Gigs", href: "/client/marketplace#gigs" },
  { name: "My Project Briefs", href: "/client/projects" },
  { name: "Contracts & Agreements", href: "/client/contracts" },
  { name: "Orders & Workroom", href: "/client/orders" },
  { name: "Escrow & Invoices", href: "/client/payments" },
];

const FREELANCER_LINKS = [
  { name: "Find Projects & Jobs", href: "/onboarding?role=freelancer" },
  { name: "My Proposals & Bids", href: "/onboarding?role=freelancer" },
  { name: "Active Client Orders", href: "/onboarding?role=freelancer" },
  { name: "My Gigs & Services", href: "/onboarding?role=freelancer" },
  { name: "Earnings & Payouts", href: "/onboarding?role=freelancer" },
  { name: "Freelancer Profile", href: "/onboarding?role=freelancer" },
];

const SUPPORT_LINKS = [
  { name: "Help & Support Center", href: "/support" },
  { name: "Terms of Service", href: "/terms" },
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Milestone Escrow Protection", href: "/escrow-agreement" },
  { name: "Cookie Policy", href: "/cookies" },
];

export default function SharedFooter() {
  const pathname = usePathname();
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  useEffect(() => {
    // Force scroll to top on route change to prevent Next.js soft nav layout clipping
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  const toggleAccordion = (id: string) => {
    setOpenAccordion(openAccordion === id ? null : id);
  };

  const isNotificationsPage = pathname === "/notifications";
  const isClientProjects = pathname?.startsWith("/client/projects");
  const isSellerSettings = pathname?.startsWith("/seller/settings");

  if (isNotificationsPage || isClientProjects || isSellerSettings) {
    return null;
  }

  return (
    <footer className="relative z-20 font-plus-jakarta bg-gradient-to-r from-[#EEF2FC] via-[#EEF2FC]/70 to-transparent dark:bg-zinc-950 border-t border-slate-200 dark:border-zinc-800 transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-12 md:px-8 lg:px-10">

        {/* Main Footer Content */}
        <div className="py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-12">

            {/* Brand & Platform Section (Left 4 columns) */}
            <div className="lg:col-span-4 flex flex-col justify-between pb-8 lg:pb-0 lg:border-r border-slate-200 dark:border-zinc-800 lg:pr-8">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    EduProva <span className="text-brand-primary">Freelance</span>
                  </h3>
                </div>

                <p className="max-w-[360px] text-body-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
                  The AI-powered freelance marketplace where top companies connect with elite talent. Real-time collaborative workrooms and guaranteed milestone escrow protection.
                </p>

                {/* Trust highlight pill */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-primary/10 dark:bg-zinc-900 border border-brand-primary/20 dark:border-zinc-800 text-brand-primary dark:text-brand-primary-light text-caption font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>100% Escrow Protected Milestones</span>
                </div>
              </div>

              {/* Social & Community Links */}
              <div className="pt-6 hidden md:block">
                <span className="text-overline text-slate-400 dark:text-zinc-500 block mb-3">
                  Connect & Follow
                </span>
                <div className="flex items-center gap-4">
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="w-9 h-9 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors shadow-2xs"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                  <a
                    href="https://twitter.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Twitter"
                    className="w-9 h-9 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors shadow-2xs"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="w-9 h-9 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors shadow-2xs"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-9 h-9 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-500 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors shadow-2xs"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Navigation Grid (Right 8 columns, 4 distinct columns) */}
            <div className="lg:col-span-8">

              {/* Mobile Accordion */}
              <div className="md:hidden flex flex-col divide-y divide-slate-200/80 dark:divide-zinc-800 border-b border-slate-200/80 dark:border-zinc-800 -mx-2 px-2 pb-0">
                {[
                  { id: "categories", title: "CATEGORIES", links: CATEGORIES_LIST },
                  { id: "clients", title: "FOR CLIENTS", links: CLIENT_LINKS },
                  { id: "freelancers", title: "FOR FREELANCERS", links: FREELANCER_LINKS },
                  { id: "support", title: "SUPPORT & TRUST", links: SUPPORT_LINKS },
                ].map((section) => (
                  <div key={section.id} className="py-2">
                    <button
                      onClick={() => toggleAccordion(section.id)}
                      className="w-full flex items-center justify-between py-4 text-left"
                    >
                      <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100 tracking-wide">
                        {section.title}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-900 dark:text-zinc-100 transition-transform duration-200 ${openAccordion === section.id ? "rotate-180" : ""}`}
                      />
                    </button>
                    <div
                      className={`transition-all duration-300 ease-in-out overflow-hidden ${openAccordion === section.id ? "max-h-[400px] opacity-100 pb-2" : "max-h-0 opacity-0"}`}
                    >
                      <ul className="space-y-3 pl-1">
                        {section.links.map((link, i) => {
                          const isLegal = link.href.startsWith("/terms") || link.href.startsWith("/privacy") || link.href.startsWith("/escrow-agreement") || link.href.startsWith("/cookies");
                          return (
                            <li key={i}>
                              <Link
                                onClick={() => window.scrollTo(0, 0)}
                                href={link.href}
                                target={isLegal ? "_blank" : undefined}
                                rel={isLegal ? "noopener noreferrer" : undefined}
                                className="text-[14.5px] text-slate-600 dark:text-zinc-400"
                              >
                                {link.name}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Mobile Connect & Follow */}
              <div className="md:hidden pt-6 pb-0">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 block mb-4 uppercase tracking-wider">
                  Connect & Follow
                </span>
                <div className="flex items-center gap-4">
                  <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-600 hover:text-brand-primary transition-colors shadow-sm">
                    <Github className="w-5 h-5" />
                  </a>
                  <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-600 hover:text-brand-primary transition-colors shadow-sm">
                    <Twitter className="w-5 h-5" />
                  </a>
                  <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-600 hover:text-brand-primary transition-colors shadow-sm">
                    <Linkedin className="w-5 h-5" />
                  </a>
                  <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-600 hover:text-brand-primary transition-colors shadow-sm">
                    <Facebook className="w-5 h-5" />
                  </a>
                </div>
              </div>

              {/* Desktop Navigation Grid */}
              <div className="hidden md:grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">

                {/* 1. Categories */}
                <div>
                  <h4 className="text-overline font-bold text-slate-900 dark:text-zinc-100">
                    Categories
                  </h4>
                  <ul className="mt-4 space-y-2.5">
                    {CATEGORIES_LIST.map((cat, i) => (
                      <li key={i}>
                        <Link
                          onClick={() => window.scrollTo(0, 0)}
                          href={cat.href}
                          className="text-caption font-medium text-slate-500 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors block leading-tight"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 2. For Clients */}
                <div>
                  <h4 className="text-overline font-bold text-slate-900 dark:text-zinc-100">
                    For Clients
                  </h4>
                  <ul className="mt-4 space-y-2.5">
                    {CLIENT_LINKS.map((link, i) => (
                      <li key={i}>
                        <Link
                          onClick={() => window.scrollTo(0, 0)}
                          href={link.href}
                          className="text-caption font-medium text-slate-500 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors block leading-tight"
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 3. For Freelancers */}
                <div>
                  <h4 className="text-overline font-bold text-slate-900 dark:text-zinc-100">
                    For Freelancers
                  </h4>
                  <ul className="mt-4 space-y-2.5">
                    {FREELANCER_LINKS.map((link, i) => (
                      <li key={i}>
                        <Link
                          onClick={() => window.scrollTo(0, 0)}
                          href={link.href}
                          className="text-caption font-medium text-slate-500 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors block leading-tight"
                        >
                          {link.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 4. Support & Trust */}
                <div>
                  <h4 className="text-overline font-bold text-slate-900 dark:text-zinc-100">
                    Support & Trust
                  </h4>
                  <ul className="mt-4 space-y-2.5">
                    {SUPPORT_LINKS.map((link, i) => {
                      const isLegal = link.href.startsWith("/terms") || link.href.startsWith("/privacy") || link.href.startsWith("/escrow-agreement") || link.href.startsWith("/cookies");
                      return (
                        <li key={i}>
                          <Link
                            onClick={() => window.scrollTo(0, 0)}
                            href={link.href}
                            target={isLegal ? "_blank" : undefined}
                            rel={isLegal ? "noopener noreferrer" : undefined}
                            className="text-caption font-medium text-slate-500 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors block leading-tight"
                          >
                            {link.name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

              </div>
            </div>

          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-200 dark:border-zinc-800 py-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <span className="text-caption text-slate-500 dark:text-zinc-500">
              © {new Date().getFullYear()} EduProva Freelance Inc. All rights reserved.
            </span>

            {/* Desktop Legal Links */}
            <div className="hidden md:flex flex-wrap items-center gap-x-6 gap-y-2 text-caption sm:text-xs text-slate-500 dark:text-zinc-400">
              <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors">Privacy Policy</Link>
              <Link href="/terms" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors">Terms of Service</Link>
              <Link href="/cookies" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors">Cookie Preferences</Link>
              <Link href="/support" className="hover:text-brand-primary dark:hover:text-brand-primary-light transition-colors flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Platform Operational</span>
              </Link>
            </div>

            {/* Mobile Legal Links */}
            <div className="md:hidden w-full flex flex-col gap-4 mt-5 text-sm font-medium text-slate-500 dark:text-zinc-400">
              <Link href="/privacy" target="_blank" className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 opacity-70" strokeWidth={1.5} /> <span>Privacy Policy</span>
              </Link>
              <Link href="/terms" target="_blank" className="flex items-center gap-3">
                <FileText className="w-4 h-4 opacity-70" strokeWidth={1.5} /> <span>Terms of Service</span>
              </Link>
              <Link href="/cookies" target="_blank" className="flex items-center gap-3">
                <Cookie className="w-4 h-4 opacity-70" strokeWidth={1.5} /> <span>Cookie Preferences</span>
              </Link>
              <Link href="/support" className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" strokeWidth={1.5} /> <span>Platform Operational</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
