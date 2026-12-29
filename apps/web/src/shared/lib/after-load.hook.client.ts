"use client";

import { useSyncExternalStore } from "react";

/** How long the browser may stay busy after the load before the parts come anyway. */
const IDLE_LIMIT_MS = 3_000;
/** Safari has no `requestIdleCallback`: a moment after the load is the next best thing. */
const NO_IDLE_CALLBACK_MS = 800;

let done = false;
let waiting = false;
const listeners = new Set<() => void>();

function finish(): void {
  done = true;
  for (const listener of listeners) listener();
}

function whenIdle(): void {
  if ("requestIdleCallback" in window) window.requestIdleCallback(finish, { timeout: IDLE_LIMIT_MS });
  else setTimeout(finish, NO_IDLE_CALLBACK_MS);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!waiting && !done) {
    waiting = true;
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
  }

  return () => listeners.delete(listener);
}

/**
 * False on the server and while the page loads, true once it has loaded and the browser had a quiet moment; it stays true
 * for the rest of the visit. For parts that are closed when the page opens: load them with `next/dynamic` once this is
 * true or as soon as somebody opens them, whichever comes first. They then never compete with the first paint.
 */
export function useAfterLoad(): boolean {
  return useSyncExternalStore(subscribe, () => done, () => false);
}
