"use client";

import { useCallback, useEffect, useState } from "react";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { fetchCurrentUser } from "@/shared/lib/client";

async function fetchAccountSnapshot() {
  const user = await fetchCurrentUser();

  return {
    userName: user.displayName ?? "حساب من",
  };
}

/** Who is signed in, for the parts around every page: the name to show, or null for a guest and until it is known. */
export function useSiteChromeAccount() {
  const [userName, setUserName] = useState<string | null>(null);

  const refreshAccount = useCallback(() => {
    void fetchAccountSnapshot()
      .then((snapshot) => {
        setUserName(snapshot.userName);
      })
      .catch(() => {
        setUserName(null);
      });
  }, []);

  useEffect(() => {
    refreshAccount();
  }, [refreshAccount]);

  useEffect(() => {
    const clearAccount = () => setUserName(null);
    window.addEventListener(signedOutEvent, clearAccount);
    // An inline sign-in (the account gate) keeps the header mounted, so it reads the new account itself.
    window.addEventListener(signedInEvent, refreshAccount);

    return () => {
      window.removeEventListener(signedOutEvent, clearAccount);
      window.removeEventListener(signedInEvent, refreshAccount);
    };
  }, [refreshAccount]);

  return { userName };
}
