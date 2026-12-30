"use client";

import { useState } from "react";

import { announceSignedIn } from "@/shared/lib";

import { useIdentityCode } from "./_identity-code.feature.client";

type SecurityResults = { password: null | string; phone: null | string };

const noResults: SecurityResults = { password: null, phone: null };

export type AccountSecurityOptions = {
  onPasswordSet: () => void;
  onPhoneChanged: (phone: string) => void;
};

/** What the phone and the password change share: one code to the current number, and what happens after a change. */
export function useAccountSecurity({ onPasswordSet, onPhoneChanged }: AccountSecurityOptions) {
  const identity = useIdentityCode();
  const [results, setResults] = useState(noResults);

  function finish(result: Partial<SecurityResults>) {
    setResults({ ...noResults, ...result });
    // The session goes on with a new cookie: the header, the server tree and the other member data load again with it.
    announceSignedIn();
  }

  return {
    /** Call it when a change starts: the result of the last one is over. */
    clearResults: () => setResults(noResults),
    /** What every change does, to read before it starts. */
    explanation: "با هر تغییر، از دستگاه‌های دیگر خارج می‌شوید و در همین دستگاه می‌مانید. خبر تغییر را هم پیامک می‌کنیم؛ برای تغییر شماره، به شماره قبلی.",
    /** For `useAccountPhoneChange` and `useAccountPasswordChange`. */
    identity,
    passwordChanged() {
      onPasswordSet();
      finish({ password: "رمز تازه ذخیره شد." });
    },
    phoneChanged(phone: string) {
      // A code that is still unused went to the old number and proves nothing for the new one.
      identity.forget();
      onPhoneChanged(phone);
      finish({ phone: "شماره شما عوض شد. از این به بعد با شماره تازه وارد شوید." });
    },
    /** What the last change did, for each of the two. */
    results,
  };
}
