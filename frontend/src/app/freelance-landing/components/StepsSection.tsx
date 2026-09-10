"use client";
import Link from "next/link";

const STEPS = [
  { num: "01", title: "Post your project", desc: "Describe what you need in minutes. Our guided form helps you write a clear brief that attracts the right talent." },
  { num: "02", title: "Review proposals", desc: "Receive tailored proposals from vetted experts within hours. Compare portfolios, ratings, and rates side by side." },
  { num: "03", title: "Collaborate & deliver", desc: "Work directly with your chosen expert via built-in messaging, file sharing, and milestone tracking." },
  { num: "04", title: "Pay when satisfied", desc: "Funds are held in escrow and released only when you approve the final work. Zero risk, total control." },
];

export default function StepsSection() {
  return (
    <section className="py-14 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12 sm:mb-16 lg:mb-20">
          <h2 className="text-[26px] sm:text-[30px] md:text-[32px] lg:text-4xl font-bold text-slate-900 mb-3 sm:mb-4 tracking-tight">
            From brief to delivery in four steps
          </h2>
          <p className="text-slate-500 text-[15px] sm:text-[17px] max-w-lg mx-auto px-4">
            Most clients receive their first proposals within 2 hours of posting.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 sm:gap-x-8 gap-y-10 sm:gap-y-12 mb-12 sm:mb-16">
          {STEPS.map((s, idx) => (
            <div key={s.num} className="text-left relative">
              <div className="relative mb-4 sm:mb-6">
                <span className="text-[60px] sm:text-[72px] font-black text-slate-100 leading-none tracking-tighter block">
                  {s.num}
                </span>
                {idx !== STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 left-[95px] right-[-20px] h-[2px] bg-slate-100 -translate-y-1/2" />
                )}
              </div>
              <h3 className="text-[15px] sm:text-[17px] font-bold text-slate-900 mb-2 sm:mb-3">{s.title}</h3>
              <p className="text-[13px] sm:text-[14px] text-slate-500 leading-relaxed pr-2 sm:pr-4">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link
            href="/login?callbackUrl=/client/post-job"
            className="inline-flex items-center justify-center h-11 px-5 bg-[#2563eb] hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors text-[15px] shadow-sm"
          >
            Post your first project <span aria-hidden="true" className="ml-1.5">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
