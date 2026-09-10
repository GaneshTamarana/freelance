"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";

/**
 * Custom hook to cleanly and reliably lock background page scrolling
 * while dialogs, slide-in drawers, or mobile menus are open.
 *
 * It simultaneously:
 * 1. Pauses Lenis smooth scrolling (lenis.stop()) so wheel events don't scroll the page.
 * 2. Sets overflow: hidden on document.body and document.documentElement.
 * 3. Adds scrollbar width compensation to document.body to prevent horizontal layout shift.
 * 4. Automatically restores original styles and resumes Lenis when unmounted or disabled.
 */
export function useBodyScrollLock(isLocked: boolean) {
  const lenis = useLenis();

  useEffect(() => {
    if (!isLocked || typeof window === "undefined") return;

    // 1. Stop Lenis smooth scroll
    try {
      lenis?.stop();
    } catch {
      // Ignore if Lenis is not active
    }

    // 2. Measure scrollbar width to prevent horizontal layout shift
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const originalBodyOverflow = document.body.style.overflow;
    const originalDocOverflow = document.documentElement.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    // 3. Lock native scrolling
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    // 4. Fallback wheel/touch listener to prevent background page scroll through backdrop
    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // Allow scrolling only inside elements explicitly marked to scroll
      if (!target.closest("[data-lenis-prevent]") && !target.closest(".custom-scrollbar") && !target.closest(".overflow-y-auto")) {
        e.preventDefault();
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);

      // Restore native scrolling
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocOverflow;
      document.body.style.paddingRight = originalPaddingRight;

      // Resume Lenis smooth scroll
      try {
        lenis?.start();
      } catch {
        // Ignore
      }
    };
  }, [isLocked, lenis]);
}
