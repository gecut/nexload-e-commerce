"use client";

import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";

import { logBrowserError, useAfterLoad } from "@/shared/lib/client";

export type LatePartProps<Props> = {
  /** Draws the part once its code is there. */
  children: (Part: ComponentType<Props>) => ReactNode;
  /** Somebody opened it. It then comes at once, and again with every new opening until it is there. */
  isOpen: boolean;
  /** The same function on every render. */
  load: () => Promise<ComponentType<Props>>;
  /** An opening found no code, because the line is down: close it, so that the next press tries again. */
  onUnavailable: () => void;
};

/**
 * A part that is closed when the page opens: a drawer, a dialog, a lightbox. Its code comes after the page or with the first
 * opening. `next/dynamic` is no choice here: when its code does not arrive, it replaces the whole page by the error page,
 * also for a visitor who opened nothing, and it never tries again.
 */
export function LatePart<Props>({ children, isOpen, load, onUnavailable }: LatePartProps<Props>) {
  const afterLoad = useAfterLoad();
  const [loaded, setLoaded] = useState<{ Part: ComponentType<Props> } | null>(null);
  const isWanted = isOpen || afterLoad;
  const openRef = useRef({ isOpen, onUnavailable });

  useEffect(() => {
    openRef.current = { isOpen, onUnavailable };
  });

  useEffect(() => {
    if (loaded || !isWanted) return;
    let isCurrent = true;

    load().then(
      (Part) => {
        if (isCurrent) setLoaded({ Part });
      },
      (error: unknown) => {
        if (!isCurrent) return;
        logBrowserError({ component: "late-part", event: "web.part.load_failed" }, error, "A deferred part did not load");
        if (openRef.current.isOpen) openRef.current.onUnavailable();
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [isOpen, isWanted, load, loaded]);

  return loaded ? children(loaded.Part) : null;
}
