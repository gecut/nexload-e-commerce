"use client";

import { useSyncExternalStore } from "react";

const newForMs = 7 * 24 * 60 * 60 * 1000;

function subscribe() {
  return () => undefined;
}

/**
 * «تازه» for a product added in the last 7 days. It is a quiet white tag, not the event colour: a
 * fresh catalogue can mark every card, and a colour on every card is no longer a moment. It reads the clock only in the browser, so a
 * cached page never freezes it; it overlays the image, so appearing after hydration shifts nothing.
 */
export function CardNewBadge({ createdAt }: { createdAt: string }) {
  const isNew = useSyncExternalStore(
    subscribe,
    () => Date.now() - Date.parse(createdAt) < newForMs,
    () => false,
  );

  if (!isNew) return null;

  return (
    <span className="bg-surface text-foreground type-label absolute top-2 inset-s-2 z-10 rounded-soft-sm px-2.5 py-0.5">
      تازه
    </span>
  );
}
