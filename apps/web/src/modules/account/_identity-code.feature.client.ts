"use client";

import { useState } from "react";

import { useResendTimer } from "@/modules/auth/features";
import { browserApi } from "@/shared/lib/client";

/**
 * The code to the current number, which proves that the session belongs to the customer. The phone and the password card
 * share it: a code that was sent less than a minute ago is still good, and the API would refuse a second one.
 */
export function useIdentityCode() {
  const { secondsLeft, start } = useResendTimer();
  const [isUnused, setIsUnused] = useState(false);

  return {
    /** Call it when a change used the code up. */
    forget: () => setIsUnused(false),
    secondsLeft,
    async send() {
      if (isUnused && secondsLeft > 0) return;
      await browserApi.auth.requestIdentityCode({});
      setIsUnused(true);
      start();
    },
  };
}

export type IdentityCode = ReturnType<typeof useIdentityCode>;
