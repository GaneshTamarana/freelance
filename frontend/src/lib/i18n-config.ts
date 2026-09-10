/**
 * Central i18n configuration — single source of truth for all supported locales.
 *
 * Usage:
 *   import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from "@/lib/i18n-config";
 *
 * When adding new languages:
 *   1. Add an entry here.
 *   2. Create the corresponding messages/<code>.json file.
 *   3. The Settings dropdown and request resolver pick it up automatically.
 */

export const DEFAULT_LOCALE = "en" as const;

export interface LocaleConfig {
  /** ISO 639-1 language code stored in DB and in the NEXT_LOCALE cookie. */
  code: string;
  /** Human-readable display name shown in the Settings dropdown. */
  label: string;
  /**
   * Whether this locale requires right-to-left layout.
   *
   * WARNING: RTL LAYOUT SUPPORT IS A SEPARATE FUTURE PHASE.
   * Locales marked rtl:true (currently only Arabic) have their translation
   * file scaffolded and string substitution wired, but NO layout mirroring,
   * logical CSS properties, icon flipping, or Tailwind RTL variants have been
   * implemented. Do not enable those changes until the dedicated RTL layout
   * phase is scoped and approved.
   */
  rtl?: boolean;
}

export const SUPPORTED_LOCALES: LocaleConfig[] = [
  { code: "en", label: "English (US)" },
  { code: "de", label: "German" },
  { code: "hi", label: "Hindi" },
  { code: "te", label: "Telugu" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "ja", label: "Japanese" },
  {
    code: "ar",
    label: "Arabic",
    // WARNING: TRANSLATIONS ONLY — RTL LAYOUT PENDING.
    // See LocaleConfig.rtl comment above before touching this flag.
    rtl: true,
  },
  { code: "pt", label: "Portuguese" },
];

/** All locale codes as a string union — e.g. "en" | "de" | "hi" | ... */
export type Locale = (typeof SUPPORTED_LOCALES)[number]["code"];

/** Ordered list of locale codes used by the next-intl request resolver. */
export const LOCALE_CODES = SUPPORTED_LOCALES.map((l) => l.code);

/**
 * Maps ISO 639-1 code -> display label.
 * Used server-side (users.service.ts) to keep globalPreferences.language
 * (display string) in sync with globalPreferences.preferredLanguage (code).
 */
export const LOCALE_CODE_TO_LABEL: Record<string, string> = Object.fromEntries(
  SUPPORTED_LOCALES.map((l) => [l.code, l.label])
);

/**
 * Maps display label -> ISO 639-1 code.
 * Used to migrate legacy globalPreferences.language values to codes.
 */
export const LOCALE_LABEL_TO_CODE: Record<string, string> = Object.fromEntries(
  SUPPORTED_LOCALES.map((l) => [l.label, l.code])
);
