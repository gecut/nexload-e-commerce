"use client";

import type { ComponentProps } from "react";

import { useRouter } from "next/navigation";

import { useAccountGate, visitorHint } from "@/shared/lib/client";
import { LinkButton } from "@/shared/ui";

import { useCart } from "./cart.provider.client";

type CheckoutLinkProps = Omit<ComponentProps<typeof LinkButton>, "href" | "onClick">;

/**
 * A checkout link outside the cart (the product page). A member goes on with the cart flushed; a
 * guest meets the account gate and goes on once signed in there. A modified click (new tab) is left
 * to the browser, whose request the proxy sends to sign-in.
 */
export function CheckoutLink(props: CheckoutLinkProps) {
  const router = useRouter();
  const openAccountGate = useAccountGate();
  const { flushPendingUpdates } = useCart();

  async function goOn() {
    await flushPendingUpdates();
    // The checkout checks the session itself, so the press waits only for the cart.
    if (visitorHint(document.cookie).session) router.push("/checkout");
    else openAccountGate({ onSignedIn: () => router.push("/checkout"), reason: "checkout" });
  }

  return (
    <LinkButton
      {...props}
      href="/checkout"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        void goOn();
      }}
    />
  );
}
