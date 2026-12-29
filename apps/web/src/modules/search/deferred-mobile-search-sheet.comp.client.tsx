"use client";

import { useEffect, useRef } from "react";

import { useLazyPart } from "@/shared/lib/client";

import type { MobileSearchSheetProps } from "./mobile-search-sheet.comp.client";

const loadSheet = () => import("./mobile-search-sheet.comp.client").then((module) => module.MobileSearchSheet);
const TRIGGER = "button[data-search-trigger]";

/**
 * The search sheet below `lg`. It comes after the page, so the tap on the header's button finds it mounted and can hand
 * the focus over inside the gesture, which iOS needs to open the keyboard. A tap that is faster loads it and is repeated.
 */
export function DeferredMobileSearchSheet(props: MobileSearchSheetProps) {
  const tappedRef = useRef(false);
  const { loaded, request } = useLazyPart(loadSheet, { media: "(max-width: 63.99rem)" });
  const isLoaded = loaded !== null;

  useEffect(() => {
    if (isLoaded) {
      if (tappedRef.current) document.querySelector<HTMLButtonElement>(TRIGGER)?.click();

      return;
    }
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || event.target.closest(TRIGGER) === null) return;
      tappedRef.current = true;
      request();
    };

    document.addEventListener("click", onClick);

    return () => document.removeEventListener("click", onClick);
  }, [isLoaded, request]);

  return loaded ? <loaded.Part {...props} /> : null;
}
