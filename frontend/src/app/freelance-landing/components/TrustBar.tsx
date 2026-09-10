"use client";

export default function TrustBar() {
  return (
    <div className="bg-white border-y border-slate-100 py-4 sm:py-5 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-center items-center gap-4 sm:gap-6 md:gap-8 lg:gap-10">
        {[
          "Zero upfront fees",
          "Milestone-based escrow",
          "Identity-verified experts",
          "24/7 support",
          "Satisfaction guarantee"
        ].map((feature) => (
          <div key={feature} className="flex items-center gap-2 shrink-0">
            <div className="flex items-center justify-center w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] rounded-full border border-blue-200 text-[#0052ff] bg-blue-50 text-[9px] sm:text-[10px] font-bold">
              ✓
            </div>
            <span className="text-[11px] sm:text-[13px] font-medium text-slate-500 whitespace-nowrap">{feature}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
