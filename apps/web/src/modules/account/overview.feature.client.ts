"use client";

import { ORPCError } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { announceSignedOut, type Notice } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";

import type { ProfileOverviewData } from "./profile.types";

/** The start page of the account: its numbers, the member as the forms of the page changed them, and the way out. */
export function useAccountOverview(initial: ProfileOverviewData) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [isSigningOut, setSigningOut] = useState(false);
  const [signOutNotice, setSignOutNotice] = useState<Notice | null>(null);

  async function signOut() {
    setSigningOut(true);
    setSignOutNotice(null);
    try {
      await browserApi.auth.signOut({});
    } catch (error) {
      // A session that had ended before is no failure. After any other error the cookie may still work, and the visitor must know.
      if (!(error instanceof ORPCError && error.code === "UNAUTHORIZED")) {
        setSignOutNotice({ text: "خروج انجام نشد و ممکن است هنوز در حساب خود باشید. دوباره تلاش کنید.", tone: "danger" });

        return;
      }
    } finally {
      setSigningOut(false);
    }
    // The storefront layout stays mounted across this navigation: the cart, the header and the server tree follow this event.
    announceSignedOut();
    router.push("/");
  }

  return {
    data,
    signOut: { isPending: isSigningOut, notice: signOutNotice, run: signOut },
    /** Shows what a form of the page has changed: the name, the phone or the password. */
    updateUser: (change: Partial<ProfileOverviewData["user"]>) =>
      setData((previous) => ({
        ...previous,
        user: { ...previous.user, ...change },
      })),
  };
}
