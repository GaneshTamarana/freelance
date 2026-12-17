import React from "react";

interface FreelanceHubLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "light" | "dark";
  showText?: boolean;
  className?: string;
  iconClassName?: string;
  textClassName?: string;
}

const SIZE_MAP = {
  sm: {
    box: "w-7 h-7 rounded-lg",
    bolt: "w-4 h-4",
    text: "text-base sm:text-lg",
    gap: "gap-2",
  },
  md: {
    box: "w-9 h-9 rounded-xl",
    bolt: "w-5 h-5",
    text: "text-[20px] sm:text-[22px]",
    gap: "gap-2.5",
  },
  lg: {
    box: "w-10 h-10 rounded-xl",
    bolt: "w-5.5 h-5.5",
    text: "text-2xl",
    gap: "gap-3",
  },
} as const;

const TEXT_VARIANT_MAP = {
  default: "text-slate-900 dark:text-white",
  light: "text-white",
  dark: "text-slate-900",
} as const;

export function FreelanceHubLogo({
  size = "md",
  variant = "default",
  showText = true,
  className = "",
  iconClassName = "",
  textClassName = "",
}: FreelanceHubLogoProps) {
  const s = SIZE_MAP[size];
  const textColor = TEXT_VARIANT_MAP[variant];

  return (
    <span className={`inline-flex items-center ${s.gap} shrink-0 select-none ${className}`}>
      <span
        className={`${s.box} bg-[#1D63ED] flex items-center justify-center text-white shadow-sm shrink-0 ${iconClassName}`}
      >
        <svg className={`${s.bolt} fill-current`} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      </span>
      {showText && (
        <span
          className={`${s.text} font-bold tracking-tight leading-none ${textColor} ${textClassName}`}
        >
          FreelanceHub
        </span>
      )}
    </span>
  );
}
