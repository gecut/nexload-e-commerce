"use client";

import { useCallback, useRef, useState } from "react";

import type { AccountGateRequest, OpenAccountGate } from "@/shared/lib/client";

import { accountGateFallbackHref } from "@/shared/lib/client";

import type { SentCodes } from "./_sent-code.feature.client";

/** The one account gate of the storefront: what it asks for, and the press that goes on after the sign-in. */
export function useAccountGateRequest() {
  const [request, setRequest] = useState<AccountGateRequest | null>(null);
  const [isOpen, setOpen] = useState(false);
  // What the visitor wants at this moment: the answer of a sign-in may come after the gate was closed, or opened for something else.
  const wantedRef = useRef<AccountGateRequest | null>(null);
  const sentCodesRef = useRef<SentCodes>(new Map());

  const open = useCallback<OpenAccountGate>((next) => {
    wantedRef.current = next;
    setRequest(next);
    setOpen(true);
  }, []);

  return {
    /** Gives the press up; nothing runs. */
    close: () => {
      wantedRef.current = null;
      setOpen(false);
    },
    isOpen,
    open,
    /** Kept after the gate closed, so its text stays while it fades. */
    reason: request?.reason ?? null,
    /** The codes of the sign-in in the gate: a gate that opens again goes on with a code that is still good. */
    sentCodesRef,
    /** Closes the gate and runs what the visitor wants; nothing runs when they gave it up. */
    signedIn: () => {
      const wanted = wantedRef.current;

      wantedRef.current = null;
      setOpen(false);
      wanted?.onSignedIn();
    },
    /** Leaves for the sign-in page, which returns here. */
    signInWithPassword: () =>
      window.location.assign(accountGateFallbackHref(`${window.location.pathname}${window.location.search}`)),
  };
}
