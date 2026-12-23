"use client";

import { useNav, useWindowInfo } from "@payloadcms/ui";
import { useEffect } from "react";

/**
 * Keeps the rail open from 1025px, where it has no button. Payload closes it up to 1440px, and above that for a person
 * who once closed it. A closed rail is `inert`: visible, but out of reach of the mouse and the keyboard.
 */
export function KeepOpen() {
  const { navOpen, setNavOpen } = useNav();
  const { breakpoints } = useWindowInfo();
  // Strictly `false`: before the first measurement there is no answer, and the open rail covers a phone.
  const isBesidePage = breakpoints.m === false;

  useEffect(() => {
    if (!isBesidePage || navOpen) return;

    // Payload closes the rail in the same commit in which the width changes, after this effect. So this waits for it.
    const timeout = setTimeout(() => {
      setNavOpen(true);
    }, 0);

    return () => {
      clearTimeout(timeout);
    };
  }, [isBesidePage, navOpen, setNavOpen]);

  return null;
}
