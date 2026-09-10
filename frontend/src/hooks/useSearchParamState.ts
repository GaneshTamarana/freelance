"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

interface UseSearchParamStateOptions {
  param: string;
  debounceMs?: number;
  defaultValue?: string;
}

export function useSearchParamState({
  param,
  debounceMs = 400,
  defaultValue = "",
}: UseSearchParamStateOptions) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [value, setValue] = useState(searchParams.get(param) || defaultValue);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(param, value);
      } else {
        params.delete(param);
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [value, debounceMs]);

  useEffect(() => {
    const urlValue = searchParams.get(param) || defaultValue;
    if (urlValue !== value) {
      setValue(urlValue);
    }
  }, [searchParams.get(param)]);

  const setValueAndSync = useCallback(
    (newValue: string) => {
      setValue(newValue);
    },
    []
  );

  const clearValue = useCallback(() => {
    setValue("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete(param);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [param, pathname, router, searchParams]);

  return { value, setValue: setValueAndSync, clearValue };
}
