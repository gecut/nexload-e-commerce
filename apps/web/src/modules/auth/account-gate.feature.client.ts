"use client";

import { useCallback, useState } from "react";

import type { AccountGateRequest, OpenAccountGate } from "@/shared/lib/client";

import { accountGateFallbackHref } from "@/shared/lib/client";

/** The one account gate of the storefront: what it asks for, and the press that goes on after the sign-in. */
export function useAccountGateRequest() {
  const [request, setRequest] = useState<AccountGateRequest | null>(null);
  const [isOpen, setOpen] = useState(false);

  const open = useCallback<OpenAccountGate>((next) => {
    setRequest(next);
    setOpen(true);
  }, []);

  return {
    /** Gives the press up; nothing runs. */
    close: () => setOpen(false),
    isOpen,
    open,
    /** Kept after the gate closed, so its text stays while it fades. */
    reason: request?.reason ?? null,
    /** Closes the gate and runs what the visitor wanted. */
    signedIn: () => {
      setOpen(false);
      request?.onSignedIn();
    },
    /** Leaves for the sign-in page, which returns here. */
    signInWithPassword: () =>
      window.location.assign(accountGateFallbackHref(`${window.location.pathname}${window.location.search}`)),
  };
}
