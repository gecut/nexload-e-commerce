"use client";

import { useCallback, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi } from "@/shared/lib/client";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.feature.client";

import { authDestination, passwordResetHref } from "./_destination.util";
import { passwordError } from "./_password-error.util";
import { useSignInPending } from "./_sign-in-pending.feature.client";
import { signInRefusal } from "./_sign-in-refusal.util";
import { sanitizePhoneNumber } from "./phone-number.util";

/** The password sign-in state; the card owns it so a tab switch keeps the typed phone. */
export function usePasswordSignIn({
  completeSignIn,
  returnUrl,
}: {
  completeSignIn: SignInCompletion["completeSignIn"];
  returnUrl: string | null;
}) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const { isPending, setPending, waitUntilLeft } = useSignInPending(useCallback(() => setPassword(""), []));

  async function signIn() {
    if (isPending) return;

    if (!isValidIranMobile(phone)) {
      setNotice({ text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.", tone: "danger" });

      return;
    }

    const wrongPassword = passwordError(password);

    if (wrongPassword) {
      setNotice({ text: wrongPassword, tone: "danger" });

      return;
    }

    setNotice(null);
    setPending(true);

    try {
      const result = await browserApi.auth.loginWithPassword({
        password,
        phone,
      });

      waitUntilLeft();
      const destination = authDestination({
        requiresProfileCompletion: result.requiresProfileCompletion,
        returnUrl,
      });

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      setNotice({ text: signInRefusal(error, "password"), tone: "danger" });
      setPending(false);
    }
  }

  return {
    clearNotice: () => setNotice(null),
    isPending,
    notice,
    password,
    phone,
    /** The page for a forgotten password, with the return address. */
    resetHref: passwordResetHref(returnUrl),
    setPassword,
    /** Reads the digits of any keyboard. */
    setPhone: (typed: string) => setPhone(sanitizePhoneNumber(typed)),
    signIn,
  };
}

export type PasswordSignIn = ReturnType<typeof usePasswordSignIn>;
