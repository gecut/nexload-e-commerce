"use client";

import { useState } from "react";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { useAddressParam } from "@/shared/lib/client";

import { useOtpSignIn } from "./_otp-sign-in.feature.client";
import { usePasswordSignIn } from "./_password-sign-in.feature.client";
import { useSignInCompletion } from "./_sign-in-completion.feature.client";

/** `otp`: the SMS code, the main path that also signs up. `password`: for a visitor who set one. */
export type SignInMode = "otp" | "password";

/**
 * Sign-in or sign-up on one page, by code or by password, which then goes to the return address. The address may ask for
 * the password with `tab=password`. While `skippedCart` has a value, it stands in place of the form.
 */
export function useUnifiedAuthCard() {
  const asked: SignInMode = useAddressParam("tab") === "password" ? "password" : "otp";
  const [chosen, setMode] = useState<SignInMode | null>(null);
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  const { completeSignIn, skippedCart } = useSignInCompletion();
  // Both flows keep their state here, so switching back keeps what was typed.
  const otp = useOtpSignIn({ completeSignIn, returnUrl });
  const passwordSignIn = usePasswordSignIn({ completeSignIn, returnUrl });

  const canSwitch = !otp.isPending && !passwordSignIn.isPending;

  function switchTo(next: SignInMode) {
    if (!canSwitch) return;
    setMode(next);
    otp.clearNotice();
    passwordSignIn.clearNotice();
  }

  return {
    /** False while a code or a password is on its way: its answer belongs to the form that sent it. */
    canSwitch,
    mode: chosen ?? asked,
    otp,
    passwordSignIn,
    skippedCart,
    switchTo,
  };
}
