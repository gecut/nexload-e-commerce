"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { announceSignedIn } from "@/shared/lib";

export type SignInCompletion = {
  /** Navigates to `destination`, or first gives `skippedCart` when the guest cart merge skipped lines. */
  completeSignIn: (
    destination: string,
    skippedCartItems: SkippedCartItem[] | undefined,
  ) => void;
  /** What to show in place of the form until the visitor goes on, or `null` while there is nothing to show. */
  skippedCart: null | { items: readonly SkippedCartItem[]; proceed: () => void };
};

/** Finishes a sign-in: the cart, the hearts and the header follow the event, also when they are hidden behind this page; skipped lines wait for «ادامه». A visitor who left this page meanwhile is not moved. */
export function useSignInCompletion(): SignInCompletion {
  const router = useRouter();
  const [waiting, setWaiting] = useState<null | { destination: string; items: SkippedCartItem[] }>(null);

  /** The visitor went to another page while the shop still checked the code or the password. */
  const isLeftRef = useRef(false);

  useEffect(() => {
    isLeftRef.current = false;

    return () => {
      isLeftRef.current = true;
    };
  }, []);

  const goTo = useCallback(
    (destination: string) => {
      announceSignedIn();
      // They are somewhere else and stay there; that page follows the event.
      if (isLeftRef.current) return;
      // Before the navigation: the router may keep «go to the sign-in page» for this address, from when the visitor was a guest.
      router.refresh();
      router.push(destination);
    },
    [router],
  );

  const completeSignIn = useCallback(
    (destination: string, skippedCartItems: SkippedCartItem[] | undefined) => {
      if (skippedCartItems && skippedCartItems.length > 0) {
        setWaiting({ destination, items: skippedCartItems });
        if (isLeftRef.current) announceSignedIn();

        return;
      }
      goTo(destination);
    },
    [goTo],
  );

  return {
    completeSignIn,
    skippedCart: waiting && { items: waiting.items, proceed: () => goTo(waiting.destination) },
  };
}
