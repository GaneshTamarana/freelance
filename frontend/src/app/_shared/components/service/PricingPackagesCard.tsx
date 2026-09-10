"use client";

import React, { useState } from "react";
import { Clock, RefreshCw, Check, ArrowRight, MessageSquare, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

interface PackageData {
  title: string;
  desc?: string;
  description?: string;
  price: string | number;
  delivery?: string;
  deliveryDays?: number | string;
  revisions: number | string;
  features?: string[];
}

interface PricingPackagesCardProps {
  serviceId: string;
  basic: PackageData;
  standard?: PackageData;
  premium?: PackageData;
  isOwner?: boolean;
  onManage?: () => void;
}

export default function PricingPackagesCard({
  serviceId,
  basic,
  standard,
  premium,
  isOwner = false,
  onManage
}: PricingPackagesCardProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<"basic" | "standard" | "premium">("basic");

  const resolvedStandard = standard || basic;
  const resolvedPremium = premium || resolvedStandard;

  const currentPkg =
    activeTab === "premium" ? resolvedPremium :
      activeTab === "standard" ? resolvedStandard :
        basic;

  // Extract numeric price for rendering USD suffix
  let numPrice = currentPkg.price;
  if (typeof numPrice === 'string') {
    numPrice = numPrice.replace(/[^0-9]/g, '');
  }

  // Format helper for Delivery string/number
  const displayDelivery = currentPkg.delivery ||
    (currentPkg.deliveryDays ? `${currentPkg.deliveryDays} Days Delivery` : "3 days delivery");

  // Format helper for Revisions string/number
  const displayRevisions = () => {
    const raw = String(currentPkg.revisions ?? "");
    const stripped = raw.replace(/\s*revisions?/gi, "").trim();
    if (!stripped || stripped.toLowerCase() === "unlimited" || stripped === "-1") {
      return "Unlimited revisions";
    }
    const n = Number(stripped);
    if (!isNaN(n)) return `${n} ${n === 1 ? "revision" : "revisions"}`;
    return `${stripped} revisions`;
  };

  const handleSelectPackage = () => {
    if (isOwner) {
      if (onManage) onManage();
      else router.push(`/seller/gigs/${serviceId}`);
    } else if (!session?.user) {
      const paymentUrl = `/client/payments?serviceId=${serviceId}&package=${activeTab}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(paymentUrl)}`);
    } else {
      router.push(`/client/payments?serviceId=${serviceId}&package=${activeTab}`);
    }
  };

  const tabs: { key: "basic" | "standard" | "premium"; label: string }[] = [
    { key: "basic", label: "BASIC" },
    { key: "standard", label: "STANDARD" },
    { key: "premium", label: "PREMIUM" }
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden select-none sticky top-24 font-plus-jakarta">
      {/* Dynamic Tabs Headers */}
      <div className="flex border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/30">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`flex-1 text-center py-4 text-[13px] font-bold tracking-wider transition-all border-b-[3px] cursor-pointer ${activeTab === t.key
              ? "border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-500 bg-white dark:bg-zinc-900"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:text-zinc-450 dark:hover:text-zinc-200"
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-6">
        {/* Price & Title */}
        <div className="flex items-baseline gap-1">
          <span className="text-[36px] font-black text-slate-900 dark:text-white leading-none">
            ₹{typeof numPrice === 'number' ? numPrice.toLocaleString('en-IN') : Number(numPrice || 0).toLocaleString('en-IN')}
          </span>
        </div>

        {/* Specs (Delivery & Revisions) */}
        <div className="flex items-center gap-6 text-[13px] font-semibold text-slate-500 dark:text-zinc-400">
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            {displayDelivery.replace(" Delivery", " delivery")}
          </span>
          <span className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-slate-400" />
            {displayRevisions()}
          </span>
        </div>

        {/* Features Checklist */}
        <div className="space-y-3">
          <ul className="space-y-3">
            {(currentPkg.features || ["1 Page Design", "Source Files", "Responsive Layout", "Basic Animations"]).slice(0, 5).map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-[13.5px] font-medium text-slate-600 dark:text-zinc-350">
                <div className="w-[18px] h-[18px] rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-emerald-500 shrink-0" strokeWidth={3.5} />
                </div>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 pt-2">
          {/* Action Button */}
          <button
            onClick={handleSelectPackage}
            className="w-full flex items-center justify-center gap-2 bg-[#0066FF] hover:bg-blue-700 text-[15px] font-bold text-white py-3.5 rounded-2xl transition-all duration-300 active:scale-[0.98] group cursor-pointer shadow-sm"
          >
            <span>{isOwner ? "Manage Gig" : "Continue"}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Contact Seller Button */}
          {!isOwner && (
            <button
              onClick={() => {
                const chatElement = document.getElementById('about-seller');
                if (chatElement) {
                  chatElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } else {
                  router.push(`/messages/new?serviceId=${serviceId}`);
                }
              }}
              className="w-full flex items-center justify-center gap-2 bg-transparent border border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-[15px] font-bold text-slate-700 py-3.5 rounded-2xl transition-all duration-300 active:scale-[0.98] cursor-pointer"
            >
              <MessageSquare className="w-[18px] h-[18px] text-slate-600" />
              <span>Contact Seller</span>
            </button>
          )}
        </div>

        {/* Guarantees */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center gap-2.5 text-[13.5px] text-slate-500">
            <Shield className="w-[18px] h-[18px] text-[#1DBF73] shrink-0" strokeWidth={2} />
            <span>Buyer protection guarantee</span>
          </div>
          <div className="flex items-center gap-2.5 text-[13.5px] text-slate-500">
            <RefreshCw className="w-[18px] h-[18px] text-[#1DBF73] shrink-0" strokeWidth={2} />
            <span>Free consultation before ordering</span>
          </div>
          <div className="flex items-center gap-2.5 text-[13.5px] text-slate-500">
            <Clock className="w-[18px] h-[18px] text-[#1DBF73] shrink-0" strokeWidth={2} />
            <span>On-time delivery or full refund</span>
          </div>
        </div>

      </div>
    </div>
  );
}
