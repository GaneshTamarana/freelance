"use client";

import { Lock, Shield, MessageSquare, Clock } from "lucide-react";

const FEATURES = [
  {
    icon: Lock,
    title: "Milestone-based escrow",
    desc: "Your payment is protected until you approve each deliverable — no surprises, no disputes."
  },
  {
    icon: Shield,
    title: "Verified expert profiles",
    desc: "Every freelancer is identity-checked, portfolio-reviewed, and skills-assessed before joining."
  },
  {
    icon: MessageSquare,
    title: "Dedicated dispute resolution",
    desc: "Our mediation team steps in quickly if anything doesn't go as planned."
  },
  {
    icon: Clock,
    title: "93% on-time delivery rate",
    desc: "The majority of FreelanceHub projects are delivered on or before the agreed deadline."
  },
];

export default function TrustFeaturesSection() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#eaf4ff] dark:bg-zinc-900/50 border-t border-slate-200/80 dark:border-zinc-800 font-plus-jakarta">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-[#0052ff] dark:text-blue-400 text-xs sm:text-[13px] font-extrabold tracking-wider uppercase mb-3 px-3 py-1 bg-white/80 dark:bg-zinc-800 rounded-full border border-blue-100 dark:border-zinc-700 shadow-2xs">
            Why FreelanceHub
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 tracking-tight">
            Why Choose FreelanceHub?
          </h2>
          <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto font-medium">
            Built for modern businesses that need reliable, high-quality talent — fast.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <div
                key={idx}
                className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-7 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0052ff] dark:text-blue-400 flex items-center justify-center mb-5 shrink-0 shadow-2xs">
                    <Icon className="w-6 h-6" strokeWidth={2.2} />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mb-2.5 tracking-tight">
                    {f.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed font-normal">
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
