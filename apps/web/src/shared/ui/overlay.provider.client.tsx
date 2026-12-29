"use client";

import { useEventListener } from "@reactuses/core/useEventListener";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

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

type OverlayContextValue = {
  activeOverlay: OverlayId | null;
  closeOverlay: (options?: CloseOverlayOptions) => void;
  isOpen: (id: OverlayId) => boolean;
  openOverlay: (id: OverlayId) => void;
};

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

  // Handle browser back gesture / button to close the overlay without leaving the page
  const handlePopState = useCallback(() => {
    if (activeOverlay) {
      historyPushedRef.current = false;
      setActiveOverlay(null);
    }
  }, [activeOverlay]);

  useEventListener("popstate", handlePopState);

  // Handle ESC key to dismiss current overlay
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeOverlay) {
        closeOverlay();
      }
    },
    [activeOverlay, closeOverlay],
  );

  useEventListener("keydown", handleKeyDown);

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
