"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi } from "@/shared/lib/client";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.feature.client";

import { authDestination, passwordResetHref } from "./_destination.util";
import { signInRefusal } from "./_sign-in-refusal.util";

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
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function signIn() {
    if (!isValidIranMobile(phone)) {
      setNotice({ text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.", tone: "danger" });

      return;
    }

    if (!password || password.length < 8) {
      setNotice({ text: "رمز عبور باید حداقل ۸ کاراکتر باشد.", tone: "danger" });

      return;
    }

    setNotice(null);
    setPending(true);

    try {
      const result = await browserApi.auth.loginWithPassword({
        password,
        phone,
      });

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
    setPhone,
    signIn,
  };
}

export type PasswordSignIn = ReturnType<typeof usePasswordSignIn>;
