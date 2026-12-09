"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { announceSignedIn } from "@/shared/lib";

import type { SignInCompletion } from "./_sign-in-completion.hook.client";

import { authDestination } from "./_destination.util";

/**
 * Where an inline sign-in stands. `otp`: phone, then code. `skipped-cart`: the guest cart merge
 * skipped lines and waits for «ادامه». `name`: a new or incomplete profile asks for the name in place.
 */
export type InlineSignInStage =
  | { items: readonly SkippedCartItem[]; kind: "skipped-cart"; needsName: boolean }
  | { kind: "name" }
  | { kind: "otp" };

// `useOtpSignIn` runs with no return url, so an incomplete profile always resolves to this exact path.
const profileCompletionDestination = authDestination({
  requiresProfileCompletion: true,
  returnUrl: null,
});

/**
 * Finishes a sign-in without leaving the page: the server components refresh, then the caller
 * continues. Nothing navigates; the destination only tells whether the profile still needs a name.
 */
export function useInlineSignInCompletion({
  onSignedIn,
}: {
  onSignedIn: () => void;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<InlineSignInStage>({ kind: "otp" });

  const finish = useCallback(() => {
    // Client state outlives this sign-in (nothing navigates): the header, cart and wishlist reload on this event.
    announceSignedIn();
    router.refresh();
    onSignedIn();
  }, [router, onSignedIn]);

  const completeSignIn = useCallback<SignInCompletion["completeSignIn"]>(
    (destination, skippedCartItems) => {
      const needsName = destination === profileCompletionDestination;

      if (skippedCartItems && skippedCartItems.length > 0) {
        setStage({ items: skippedCartItems, kind: "skipped-cart", needsName });

        return;
      }
      if (needsName) {
        setStage({ kind: "name" });

        return;
      }
      finish();
    },
    [finish],
  );

  const continueAfterNotice = useCallback(() => {
    if (stage.kind === "skipped-cart" && stage.needsName) {
      setStage({ kind: "name" });

      return;
    }
    finish();
  }, [finish, stage]);

  return { completeSignIn, continueAfterNotice, finish, stage };
}
