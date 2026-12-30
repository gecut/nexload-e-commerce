"use client";

import { useEffect, useState } from "react";

/** The CMS sends one code a minute to one number for one purpose. */
export const RESEND_PAUSE_MS = 60_000;

/**
 * The seconds until another code may be asked for. It counts to a moment, not ticks, because a phone holds the timers
 * of a page back while the customer reads the SMS.
 */
export function useResendTimer() {
  const [timer, setTimer] = useState({ endsAt: 0, now: 0 });
  const secondsLeft = Math.max(
    0,
    Math.ceil((timer.endsAt - timer.now) / 1_000),
  );
  const isRunning = secondsLeft > 0;

  useEffect(() => {
    if (!isRunning) return;
    const tick = () => setTimer(({ endsAt }) => ({ endsAt, now: Date.now() }));
    const interval = setInterval(tick, 1_000);

    document.addEventListener("visibilitychange", tick);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [isRunning]);

  return {
    secondsLeft,
    /** Starts the pause; call it when a code was sent, or later with the moment when it was. */
    start: (sentAt = Date.now()) =>
      setTimer({ endsAt: sentAt + RESEND_PAUSE_MS, now: Date.now() }),
  };
}
