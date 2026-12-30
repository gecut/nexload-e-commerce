"use client";

import { useCallback, useState } from "react";

import type { Notice } from "@/shared/lib";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { browserApi, useAddressParam } from "@/shared/lib/client";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import { authDestination, signInHref } from "./_destination.util";
import { passwordError, passwordRule } from "./_password-error.util";
import { useSentCode } from "./_sent-code.feature.client";
import { useSignInCompletion } from "./_sign-in-completion.feature.client";
import { useSignInPending } from "./_sign-in-pending.feature.client";
import { codeRequestRefusal, isCodeRefusal, signInRefusal } from "./_sign-in-refusal.util";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { sanitizePhoneNumber } from "./phone-number.util";

/**
 * A new password for a phone number: `submit` first sends a code to the number, then saves the password with the code,
 * signs the customer in and goes to the return address. While `skippedCart` has a value, it stands in place of the form.
 */
export function usePasswordResetForm() {
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  const [step, setStep] = useState<"code" | "phone">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<null | string>(null);
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const { completeSignIn, skippedCart } = useSignInCompletion();
  const { ask, forget, secondsLeft, tokenFor } = useSentCode((to) => browserApi.auth.requestPasswordReset({ phone: to }));

  function clearMessages() {
    setCodeError(null);
    setNotice(null);
  }

  /** The number stays as it was typed. */
  const backToPhone = useCallback(() => {
    setStep("phone");
    setCode("");
    setPassword("");
    setCodeError(null);
    setNotice(null);
  }, []);
  const { isPending, setPending, waitUntilLeft } = useSignInPending(backToPhone);

  async function sendCode() {
    clearMessages();
    setPending(true);

    try {
      await ask(phone);
      setCode("");
      setStep("code");
      setNotice({
        text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.",
        tone: "info",
      });
    } catch (error) {
      const text = codeRequestRefusal(error);

      // The code step asks for another code at the code itself.
      if (step === "code") setCodeError(text);
      else setNotice({ text, tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  async function savePassword(challengeToken: string) {
    const isCodeWhole = code.length === OTP_LENGTH;
    const wrongPassword = passwordError(password);

    setCodeError(isCodeWhole ? null : "کد پیامک‌شده را کامل وارد کنید.");
    setNotice(wrongPassword ? { text: wrongPassword, tone: "danger" } : null);
    if (!isCodeWhole || wrongPassword) return;
    setPending(true);

    try {
      const result = await browserApi.auth.resetPassword({
        challengeToken,
        code,
        password,
        phone,
      });

      forget(phone);
      waitUntilLeft();
      const destination = authDestination({
        requiresProfileCompletion: result.requiresProfileCompletion,
        returnUrl,
      });

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      const text = signInRefusal(error, "code");

      if (isCodeRefusal(error)) setCodeError(text);
      else setNotice({ text, tone: "danger" });
      setPending(false);
    }
  }

  async function submit() {
    if (isPending) return;
    const challengeToken = step === "code" ? tokenFor(phone) : null;

    if (challengeToken) {
      await savePassword(challengeToken);

      return;
    }
    if (!isValidIranMobile(phone)) {
      setNotice({
        text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.",
        tone: "danger",
      });

      return;
    }
    await sendCode();
  }

  return {
    code,
    /** Why the code was refused, or why another one was not sent. */
    codeError,
    /** Back to the phone number, which stays as it was typed. */
    editPhone() {
      // The code of this number is used at this moment, and the answer may already sign in.
      if (isPending) return;
      backToPhone();
    },
    isPending,
    notice,
    password,
    /** What the new password must be. */
    passwordRule,
    phone,
    async resendCode() {
      if (secondsLeft > 0 || isPending) return;
      await sendCode();
    },
    /** Seconds until another code may be asked for. */
    secondsLeft,
    /** Reads the digits of any keyboard. */
    setCode: (typed: string) => setCode(sanitizeOtpCode(typed)),
    setPassword,
    /** Reads the digits of any keyboard. A number whose code is on the way or was sent stays, because the code belongs to it. */
    setPhone: (typed: string) => {
      if (!isPending && step === "phone") setPhone(sanitizePhoneNumber(typed));
    },
    /** Back to the sign-in page, with the return address. */
    signInHref: signInHref(returnUrl),
    skippedCart,
    /** `phone`: the number is asked for. `code`: the code was sent, so the number is fixed. */
    step,
    submit,
  };
}

export type PasswordReset = ReturnType<typeof usePasswordResetForm>;
