"use client";

import type { ComponentProps } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import type { AccountGateReason } from "@/shared/lib/client";

import { fetchCurrentUser, useAccountGate } from "@/shared/lib/client";

type AccountLinkProps = ComponentProps<typeof Link> & { href: string; reason: AccountGateReason };

/**
 * A link to a member page (`/profile/...`). A member follows it; a guest meets the account gate
 * first and lands on the page once signed in, instead of being bounced to the auth page.
 * A modified click (new tab) is left to the browser.
 */
export function AccountLink({ href, onClick, reason, ...props }: AccountLinkProps) {
  const router = useRouter();
  const openAccountGate = useAccountGate();

  return (
    <Link
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        fetchCurrentUser().then(
          () => router.push(href),
          () => openAccountGate({ onSignedIn: () => router.push(href), reason }),
        );
      }}
    />
  );
}
