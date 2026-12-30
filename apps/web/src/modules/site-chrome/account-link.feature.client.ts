"use client";

import { useRouter } from "next/navigation";

import { type AccountGateReason, useAccountGate, visitorHint } from "@/shared/lib/client";

export type AccountLinkTarget = { href: string; reason: AccountGateReason };

/**
 * The way to a member page (`/profile/...`). A member goes there; a guest meets the account gate
 * first and lands on the page once signed in, instead of being bounced to the auth page.
 */
export function useSiteChromeAccountLink({ href, reason }: AccountLinkTarget) {
  const router = useRouter();
  const openAccountGate = useAccountGate();

  function follow() {
    // The server checks the session of the page anyway, so the press never waits for the API.
    if (visitorHint(document.cookie).session) router.push(href);
    else openAccountGate({ onSignedIn: () => router.push(href), reason });
  }

  return { follow };
}
