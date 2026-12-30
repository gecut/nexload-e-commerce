"use client";

import { useEffect, useState } from "react";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { fetchCurrentUser } from "@/shared/lib/client";

/** Who is signed in, for the parts around every page: the name to show, or null for a guest and until it is known. */
export function useSiteChromeAccount() {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    /** Counts everything that makes an answer on its way too old: a newer reading, a sign-out, the end of the header. */
    let revision = 0;

    function refreshAccount() {
      revision += 1;
      const own = revision;

      void fetchCurrentUser()
        .then((user) => user.displayName ?? "حساب من")
        // The API client logged a failure; it shows as a guest.
        .catch(() => null)
        .then((name) => {
          if (own === revision) setUserName(name);
        });
    }

    function clearAccount() {
      revision += 1;
      setUserName(null);
    }

    refreshAccount();
    window.addEventListener(signedOutEvent, clearAccount);
    // An inline sign-in (the account gate) keeps the header mounted, so it reads the new account itself.
    window.addEventListener(signedInEvent, refreshAccount);

    return () => {
      revision += 1;
      window.removeEventListener(signedOutEvent, clearAccount);
      window.removeEventListener(signedInEvent, refreshAccount);
    };
  }, []);

  return { userName };
}
