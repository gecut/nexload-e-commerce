"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";
import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { announceSignedIn } from "@/shared/lib";

import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";

type SkippedCart = { destination: string; items: SkippedCartItem[] };

export type SignInCompletion = {
  /** Navigates to `destination`, or first shows the skipped-cart notice when the guest cart merge skipped lines. */
  completeSignIn: (
    destination: string,
    skippedCartItems: SkippedCartItem[] | undefined,
  ) => void;
  /** The notice to render in place of the form, or `null` while there is nothing to show. */
  skippedCartNotice: ReactNode;
};

/** Finishes a sign-in: the cart, the hearts and the header follow the event, also when they are hidden behind this page; skipped lines wait for «ادامه». */
export function useSignInCompletion(): SignInCompletion {
  const router = useRouter();
  const [skippedCart, setSkippedCart] = useState<SkippedCart | null>(null);

  const goTo = useCallback(
    (destination: string) => {
      announceSignedIn();
      // Before the navigation: the router may keep «go to the sign-in page» for this address, from when the visitor was a guest.
      router.refresh();
      router.push(destination);
    },
    [router],
  );

  const completeSignIn = useCallback(
    (destination: string, skippedCartItems: SkippedCartItem[] | undefined) => {
      if (skippedCartItems && skippedCartItems.length > 0) {
        setSkippedCart({ destination, items: skippedCartItems });

        return;
      }
      goTo(destination);
    },
    [goTo],
  );

  const skippedCartNotice = skippedCart ? (
    <SkippedCartNotice
      items={skippedCart.items}
      onContinue={() => goTo(skippedCart.destination)}
    />
  ) : null;

  return { completeSignIn, skippedCartNotice };
}
