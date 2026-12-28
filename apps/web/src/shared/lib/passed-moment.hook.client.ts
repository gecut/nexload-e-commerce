"use client";

import { useSyncExternalStore } from "react";

import { lastPassedMoment, nextMomentDelay } from "./_passed-moment.util";

/**
 * Calls `notify` when the next of `moments` arrives, and when the page is seen again: a hidden tab, a sleeping phone or
 * a page from the back cache holds its timers back.
 */
function watchMoments(moments: readonly string[], notify: () => void) {
  if (nextMomentDelay(moments, Date.now()) === null) return () => undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function arm() {
    clearTimeout(timer);
    const delay = nextMomentDelay(moments, Date.now());

    if (delay !== null) timer = setTimeout(check, delay);
  }
  function check() {
    notify();
    arm();
  }
  arm();
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);

  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("pageshow", check);
  };
}

/**
 * The last of `moments` that has passed, in milliseconds, or 0. The component renders again exactly at each moment.
 * The server and the first browser render answer 0, so a cached page hydrates with the prices it was built with.
 */
export function usePassedMoment(moments: readonly string[]): number {
  return useSyncExternalStore(
    (notify) => watchMoments(moments, notify),
    () => lastPassedMoment(moments, Date.now()),
    () => 0,
  );
}
