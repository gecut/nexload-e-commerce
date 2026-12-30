"use client";

import { useEffect, useRef } from "react";

import { missedSessionChange } from "./_session-restore.util";
import { onPageShown } from "./page-shown.util";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { onOtherTab } from "./tabs.service";
import { visitorHint } from "./visitor-hint.util";

export type SessionChange = "signed-in" | "signed-out";

const listeners = new Set<() => void>();
let last: SessionChange = "signed-out";
/** Counts the changes, so a component that was hidden knows that it missed one. */
let revision = 0;

function heard(change: SessionChange) {
  last = change;
  revision += 1;
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") {
  /** Whether the page shows a member. Not read at `pagehide`: a sign-out clears the cookie before the page goes. */
  let isMemberPage = visitorHint(document.cookie).session;
  // Not through `announceSignedIn` and `announceSignedOut`, or the tabs would answer each other.
  const dispatch = (change: SessionChange) => window.dispatchEvent(new Event(change === "signed-in" ? signedInEvent : signedOutEvent));

  window.addEventListener(signedInEvent, () => {
    isMemberPage = true;
    heard("signed-in");
  });
  window.addEventListener(signedOutEvent, () => {
    isMemberPage = false;
    heard("signed-out");
  });
  onOtherTab("signed-in", () => dispatch("signed-in"));
  onOtherTab("signed-out", () => dispatch("signed-out"));
  onPageShown((isRestored) => {
    const change = isRestored ? missedSessionChange({ isMember: visitorHint(document.cookie).session, wasMember: isMemberPage }) : null;

    if (change) dispatch(change);
  });
}

/**
 * Runs `listener` when somebody signed in or the session ended, in this tab or another one. Next.js keeps the pages of the
 * last visits hidden without their effects; such a component hears of a change it missed when it is shown again.
 * `listener` must be stable.
 */
export function useSessionChange(listener: (change: SessionChange) => void): void {
  const seen = useRef<null | number>(null);

  useEffect(() => {
    const hear = () => {
      const isNews = seen.current !== null && seen.current !== revision;

      seen.current = revision;
      if (isNews) listener(last);
    };

    hear();
    listeners.add(hear);

    return () => {
      listeners.delete(hear);
    };
  }, [listener]);
}
