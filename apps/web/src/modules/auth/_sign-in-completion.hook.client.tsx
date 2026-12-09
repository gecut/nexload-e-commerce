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

/** Finishes a sign-in: the storefront reloads the merged cart from the server after navigation; skipped lines wait for «ادامه». */
export function useSignInCompletion(): SignInCompletion {
  const router = useRouter();
  const [skippedCart, setSkippedCart] = useState<SkippedCart | null>(null);

  const goTo = useCallback(
    (destination: string) => {
      // The wishlist keeps module state across client navigation; this event makes it load the member's list.
      announceSignedIn();
      router.push(destination);
      router.refresh();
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
