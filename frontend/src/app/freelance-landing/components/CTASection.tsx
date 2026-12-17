"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function CTASection() {
  return (
    <section className="py-14 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden bg-[#1d4ed8] rounded-[24px] sm:rounded-[28px] lg:rounded-[32px] py-12 sm:py-16 lg:py-20 px-5 sm:px-8 text-center shadow-lg">
          {/* Background decorative circles */}
          <div className="absolute -top-[120px] -right-[60px] w-[250px] sm:w-[350px] h-[250px] sm:h-[350px] rounded-full bg-white/[0.06] pointer-events-none" />
          <div className="absolute -bottom-[120px] -left-[60px] w-[220px] sm:w-[300px] h-[220px] sm:h-[300px] rounded-full bg-white/[0.06] pointer-events-none" />

          <div className="relative z-10">
            <h2 className="text-[26px] sm:text-[30px] md:text-[34px] lg:text-[36px] xl:text-[40px] font-bold text-white mb-4 sm:mb-5 tracking-tight">
              Ready to get the work done?
            </h2>
            <p className="text-[14px] sm:text-[16px] lg:text-[17px] text-white/80 leading-relaxed mb-8 sm:mb-10 max-w-[600px] mx-auto px-2">
              Join 50,000+ clients who trust FreelanceHub to deliver quality work — on time, on budget, with zero upfront risk.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
              <Link
                href="/login?callbackUrl=/client/post-job"
                className="inline-flex items-center justify-center h-11 px-5 bg-white hover:bg-slate-50 text-[#1d4ed8] font-semibold rounded-xl transition-colors text-[15px] shadow-sm w-full sm:w-auto"
              >
                Post a project — it&apos;s free <ArrowRight className="ml-1.5 w-[16px] sm:w-[18px] h-[16px] sm:h-[18px] stroke-[2.5]" />
              </Link>
              <Link
                href="/browse-freelancers"
                className="inline-flex items-center justify-center h-11 px-5 bg-transparent hover:bg-white/10 text-white border border-white/20 font-semibold rounded-xl transition-colors text-[15px] w-full sm:w-auto"
              >
                Browse freelancers
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
