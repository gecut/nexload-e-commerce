"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAfterLoad } from "@/shared/lib/client";

export type OverlayId =
  | "mobile-menu"
  | "cart-drawer"
  | "filter-sheet"
  | "search"
  | "sort-sheet"
  | (string & {});

export type CloseOverlayOptions = {
  isNavigating?: boolean;
};

/** The part of the Navigation API that tells the direction of a step. Without it every step counts as one back. */
type NavigationHistory = EventTarget & { currentEntry: { index: number } | null };

type OverlayContextValue = {
  activeOverlay: OverlayId | null;
  closeOverlay: (options?: CloseOverlayOptions) => void;
  isOpen: (id: OverlayId) => boolean;
  openOverlay: (id: OverlayId) => void;
};

/** Name, syntax and initial value as in `DrawerPopup` of Base UI, which ignores a property that is registered already. */
const drawerProperties = [
  ["--drawer-swipe-movement-x", "<length>", "0px"],
  ["--drawer-swipe-movement-y", "<length>", "0px"],
  ["--drawer-snap-point-offset", "<length>", "0px"],
  ["--drawer-swipe-progress", "<number>", "0"],
  ["--drawer-swipe-strength", "<number>", "1"],
] as const;

function registerDrawerProperties(): void {
  if (!("registerProperty" in CSS)) return;
  for (const [name, syntax, initialValue] of drawerProperties) {
    try {
      CSS.registerProperty({ inherits: false, initialValue, name, syntax });
    } catch {
      // Registered already, by an earlier mount or by a drawer that was faster.
    }
  }
}

const OverlayContext = createContext<OverlayContextValue | null>(null);

export type OverlayProviderProps = {
  children: ReactNode;
};

/** Tells when the address of the page changed. A leaf of its own: `usePathname()` suspends in the shell of an unknown address. */
function NavigationWatch({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const previous = useRef(pathname);

  // Before the paint, so the next page never shows under an overlay of the page before.
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    onNavigate();
  }, [onNavigate, pathname]);

  return null;
}

export function OverlayProvider({ children }: OverlayProviderProps) {
  const [activeOverlay, setActiveOverlay] = useState<OverlayId | null>(null);
  const historyPushedRef = useRef(false);

  const closeAfterNavigation = useCallback(() => {
    historyPushedRef.current = false;
    setActiveOverlay(null);
  }, []);

  const closeOverlay = useCallback((options?: CloseOverlayOptions) => {
    setActiveOverlay((current) => {
      if (!current) return null;
      if (options?.isNavigating) {
        historyPushedRef.current = false;

        return null;
      }
      if (historyPushedRef.current && typeof window !== "undefined") {
        historyPushedRef.current = false;
        if (window.history.state?.overlayActive) {
          window.history.back();
        }
      }

      return null;
    });
  }, []);

  const openOverlay = useCallback((id: OverlayId) => {
    setActiveOverlay((prev) => {
      if (prev === id) return prev;
      if (typeof window !== "undefined" && !historyPushedRef.current) {
        window.history.pushState({ overlayActive: true, overlayId: id }, "");
        historyPushedRef.current = true;
      }

      return id;
    });
  }, []);

  const isOpen = useCallback(
    (id: OverlayId) => activeOverlay === id,
    [activeOverlay],
  );

  // An open overlay has an entry of its own in the history, and a navigation out of it leaves that entry behind. A visitor
  // who comes back would stand on it, on the page under the overlay, and need a second press. So nobody stops there.
  useEffect(() => {
    const { navigation } = window as { navigation?: NavigationHistory };
    const steps = { before: 0, now: navigation?.currentEntry?.index ?? 0 };
    const remember = () => {
      const index = navigation?.currentEntry?.index ?? 0;

      if (index === steps.now) return;
      steps.before = steps.now;
      steps.now = index;
    };
    const skipLeftOverlay = (event: PopStateEvent) => {
      // Browsers do not agree which of the two events comes first.
      remember();
      if (historyPushedRef.current || !(event.state as { overlayActive?: boolean } | null)?.overlayActive) return;
      if (steps.now > steps.before) window.history.forward();
      else window.history.back();
    };

    navigation?.addEventListener("currententrychange", remember);
    window.addEventListener("popstate", skipLeftOverlay);

    return () => {
      navigation?.removeEventListener("currententrychange", remember);
      window.removeEventListener("popstate", skipLeftOverlay);
    };
  }, []);

  const afterLoad = useAfterLoad();

  // The drawer registers these properties when the first one opens, and each registration makes the browser compute the
  // style of the whole page again: about 100 ms of the first press on a phone. Registered in a quiet moment before, the
  // drawer finds them there.
  useEffect(() => {
    if (afterLoad) registerDrawerProperties();
  }, [afterLoad]);

  // Plain listeners: `useEventListener` of @reactuses/core brings a deep comparison along, 4 KB on every page.
  useEffect(() => {
    if (activeOverlay === null) return;
    // The browser's back gesture or button closes the overlay without leaving the page.
    const closeOnBack = () => {
      historyPushedRef.current = false;
      setActiveOverlay(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeOverlay();
    };

    window.addEventListener("popstate", closeOnBack);
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("popstate", closeOnBack);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [activeOverlay, closeOverlay]);

  const value = useMemo<OverlayContextValue>(
    () => ({
      activeOverlay,
      closeOverlay,
      isOpen,
      openOverlay,
    }),
    [activeOverlay, closeOverlay, isOpen, openOverlay],
  );

  return (
    <OverlayContext.Provider value={value}>
      <Suspense fallback={null}>
        <NavigationWatch onNavigate={closeAfterNavigation} />
      </Suspense>
      {children}
    </OverlayContext.Provider>
  );
}

export function useOverlay(): OverlayContextValue {
  const context = useContext(OverlayContext);

  if (!context) {
    throw new Error("useOverlay must be used within an OverlayProvider");
  }

  return context;
}
