"use client";

import type { ComponentProps } from "react";

import { useRouter } from "next/navigation";

import type { AccountGateReason } from "@/shared/lib/client";

import { useAccountGate, visitorHint } from "@/shared/lib/client";
import { IntentLink } from "@/shared/ui";

type AccountLinkProps = Omit<ComponentProps<typeof IntentLink>, "idle"> & { href: string; reason: AccountGateReason };

/**
 * A link to a member page (`/profile/...`). A member follows it; a guest meets the account gate
 * first and lands on the page once signed in, instead of being bounced to the auth page.
 * A modified click (new tab) is left to the browser.
 */
export function AccountLink({ href, onClick, reason, ...props }: AccountLinkProps) {
  const router = useRouter();
  const openAccountGate = useAccountGate();

  return (
    <IntentLink
      {...props}
      idle="nothing"
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        // The server checks the session of the page anyway, so the press never waits for the API.
        if (visitorHint(document.cookie).session) router.push(href);
        else openAccountGate({ onSignedIn: () => router.push(href), reason });
      }}
    />
  );
}
