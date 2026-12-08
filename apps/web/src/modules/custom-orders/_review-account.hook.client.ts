"use client";

import { useCallback, useEffect, useState } from "react";

import { browserApi, fetchCurrentUser, readableApiError } from "@/shared/lib/client";

export type ReviewAddress = Awaited<ReturnType<typeof browserApi.customers.listAddresses>>[number];

/** Who is placing the order: unknown while checking, a sign-in when signed out, the saved addresses when signed in. */
export type ReviewAccount =
  | { addresses: ReviewAddress[]; status: "ready" }
  | { message: string; status: "failed" }
  | { status: "checking" }
  | { status: "loading" }
  | { status: "signed-out" };

/**
 * The review step's account: the session is checked once on mount; signing in inside the step
 * loads the addresses in place, so the wizard and its files stay in memory.
 */
export function useReviewAccount() {
  const [account, setAccount] = useState<ReviewAccount>({ status: "checking" });

  const loadAddresses = useCallback(async () => {
    setAccount({ status: "loading" });
    try {
      setAccount({ addresses: await browserApi.customers.listAddresses({}), status: "ready" });
    } catch (error) {
      // The browser API adapter logged the failure; the step shows it with a retry.
      setAccount({ message: readableApiError(error), status: "failed" });
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchCurrentUser().then(
      () => {
        if (active) void loadAddresses();
      },
      () => {
        // `auth.me` refuses a signed-out visitor; the step offers the sign-in instead.
        if (active) setAccount({ status: "signed-out" });
      },
    );

    return () => {
      active = false;
    };
  }, [loadAddresses]);

  return { account, loadAddresses };
}
