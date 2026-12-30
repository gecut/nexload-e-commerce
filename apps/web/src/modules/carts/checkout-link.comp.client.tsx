"use client";

import type { ComponentProps } from "react";

import { LinkButton } from "@/shared/ui";

import { useCartCheckoutLink } from "./checkout-link.feature.client";

type CheckoutLinkProps = Omit<ComponentProps<typeof LinkButton>, "href" | "onClick">;

/**
 * A checkout link outside the cart (the product page). A modified click (new tab) is left to the browser, whose request
 * the proxy sends to sign-in.
 */
export function CheckoutLink(props: CheckoutLinkProps) {
  const { goToCheckout } = useCartCheckoutLink();

  return (
    <LinkButton
      {...props}
      href="/checkout"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        void goToCheckout();
      }}
    />
  );
}
