"use client";

import { createContext, useCallback, useContext } from "react";

import { loginRedirect } from "./login-redirect.util";

/** Why an action needs an account; each reason has its own copy in the gate dialog. */
export type AccountGateReason = "account" | "checkout" | "review" | "stock-alert" | "wishlist";

export type AccountGateRequest = {
  /** Runs once the visitor signed in inside the gate; never after a dismissal. */
  onSignedIn: () => void;
  reason: AccountGateReason;
};

export type OpenAccountGate = (request: AccountGateRequest) => void;

/** Filled by `AccountGateProvider` (modules/auth); null outside the storefront chrome. */
export const AccountGateContext = createContext<null | OpenAccountGate>(null);

/** The full auth page that returns to `returnTo`: the password route and the no-provider fallback. */
export function accountGateFallbackHref(returnTo: string): string {
  return loginRedirect(returnTo);
}

/**
 * Opens the account gate: the modal that asks a guest to sign in before an account-only action,
 * instead of sending them to the auth page.
 *
 * **Purpose.** The guest sees why this action needs an account (the copy for `reason`) and that it
 * takes under a minute, signs in inside the modal with an SMS code, and the action they wanted then
 * runs. The page and its state stay where they were.
 *
 * **Usage.** Call the returned function when the action meets a guest: on a `signed-out` /
 * `UNAUTHORIZED` answer from the API, or before the action when the page already knows the visitor
 * is a guest. Pass what to run after the sign-in as `onSignedIn`; a dismissed gate runs nothing.
 * Make `onSignedIn` safe to repeat: the member's data may already hold the result (for example a
 * product wished on another device), so add, never toggle. `AccountGateProvider` (modules/auth)
 * must be mounted above the caller; the storefront layout does it. Without it the hook falls back to
 * the auth page, which returns here. A new reason needs its copy in `accountGateCopy`.
 *
 * @example
 * const openAccountGate = useAccountGate();
 *
 * async function like() {
 *   const wish = () => changeWishlist(productId, true);
 *
 *   if ((await wish()) === "signed-out") {
 *     openAccountGate({ reason: "wishlist", onSignedIn: () => void wish() });
 *   }
 * }
 */
export function useAccountGate(): OpenAccountGate {
  const open = useContext(AccountGateContext);

  return useCallback<OpenAccountGate>(
    (request) => {
      if (open) {
        open(request);

        return;
      }
      window.location.assign(accountGateFallbackHref(`${window.location.pathname}${window.location.search}`));
    },
    [open],
  );
}
