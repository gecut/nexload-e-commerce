"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { onPageShown } from "@/shared/lib/client";

/**
 * The way to the gateway and back. One press at a time, and the wait lasts while the browser leaves. A visitor who comes
 * back may find the page as it was left, still waiting: the wait then ends, and `onComeBack` runs.
 */
export function usePaymentVisit(
  /** Must be stable. */
  onComeBack: () => void,
) {
  const [isPending, setPending] = useState(false);
  // A ref beside `isPending`, because two presses can come before the page is drawn again.
  const stage = useRef<"busy" | "idle" | "leaving">("idle");

  const end = useCallback(() => {
    stage.current = "idle";
    setPending(false);
  }, []);

  useEffect(() => {
    function comeBack() {
      if (stage.current !== "leaving") return;
      end();
      onComeBack();
    }
    // The visitor was on another page of the shop when the gateway opened, so the event passed while this page was hidden.
    comeBack();

    return onPageShown((isRestored) => {
      if (isRestored) comeBack();
    });
  }, [end, onComeBack]);

  return {
    /** False when something is under way already: the press then does nothing. */
    begin: (): boolean => {
      if (stage.current !== "idle") return false;
      stage.current = "busy";
      setPending(true);

      return true;
    },
    end,
    /** As `isPending`, but true from the press on, before the page is drawn again. */
    isBusy: () => stage.current !== "idle",
    isPending,
    /** Opens the gateway; the wait goes on until the visitor comes back. */
    leaveFor: (url: string) => {
      stage.current = "leaving";
      window.location.assign(url);
    },
  };
}
