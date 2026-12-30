"use client";

import type { ComponentProps } from "react";

import { IntentLink } from "@/shared/ui";

import { type AccountLinkTarget, useSiteChromeAccountLink } from "./account-link.feature.client";

type AccountLinkProps = AccountLinkTarget & Omit<ComponentProps<typeof IntentLink>, "href" | "idle">;

/**
 * A link to a member page (`/profile/...`); a guest signs in first (`useSiteChromeAccountLink`).
 * A modified click (new tab) is left to the browser.
 */
export function AccountLink({ href, onClick, reason, ...props }: AccountLinkProps) {
  const { follow } = useSiteChromeAccountLink({ href, reason });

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
        follow();
      }}
    />
  );
}
