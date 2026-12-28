"use client";

import { useState } from "react";

import { browserApi } from "@/shared/lib/client";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.hook.client";

import { authDestination } from "./_destination.util";
import { signInRefusal } from "./_sign-in-refusal.util";

/** The password sign-in state; the card owns it so a tab switch keeps the typed phone. */
export function usePasswordSignIn({
  completeSignIn,
  returnUrl,
}: {
  completeSignIn: SignInCompletion["completeSignIn"];
  returnUrl: string | null;
}) {
  const [passwordPhone, setPasswordPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordPending, setIsPasswordPending] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  // Password Login Handler
  async function handlePasswordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidIranMobile(passwordPhone)) {
      setPasswordMessage("لطفاً شماره موبایل خود را به طور کامل وارد کنید.");

      return;
    }

    if (!password || password.length < 8) {
      setPasswordMessage("رمز عبور باید حداقل ۸ کاراکتر باشد.");

      return;
    }

    setPasswordMessage(null);
    setIsPasswordPending(true);

    try {
      const result = await browserApi.auth.loginWithPassword({
        password,
        phone: passwordPhone,
      });

      const destination = authDestination({
        requiresProfileCompletion: result.requiresProfileCompletion,
        returnUrl,
      });

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      setPasswordMessage(signInRefusal(error, "password"));
      setIsPasswordPending(false);
    }
  }

  return {
    handlePasswordLogin,
    isPasswordPending,
    password,
    passwordMessage,
    passwordPhone,
    setPassword,
    setPasswordMessage,
    setPasswordPhone,
  };
}

export type PasswordSignIn = ReturnType<typeof usePasswordSignIn>;
