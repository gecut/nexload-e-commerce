"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { browserApi, useAddressParam } from "@/shared/lib/client";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import { authDestination, signInHref } from "./_destination.util";
import { passwordError, passwordRule } from "./_password-error.util";
import { useSignInCompletion } from "./_sign-in-completion.feature.client";
import { signInRefusal } from "./_sign-in-refusal.util";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { passwordLength } from "./password-length.constants";
import { sanitizePhoneNumber } from "./phone-number.util";

/**
 * A new password for a phone number: `submit` first sends a code to the number, then saves the password with the code,
 * signs the customer in and goes to the return address. While `skippedCart` has a value, it stands in place of the form.
 */
export function usePasswordResetForm() {
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const { completeSignIn, skippedCart } = useSignInCompletion();

  async function submit() {
    if (isPending) return;
    setNotice(null);
    setPending(true);

    try {
      if (!challengeToken) {
        if (!isValidIranMobile(phone)) {
          setNotice({
            text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.",
            tone: "danger",
          });
          setPending(false);

          return;
        }

        const result = await browserApi.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setNotice({
          text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.",
          tone: "info",
        });
        setPending(false);

        return;
      }

      if (code.length !== OTP_LENGTH || password.length < passwordLength.min) {
        setNotice({
          text: "کد پیامک‌شده و رمز جدید (دست‌کم ۸ کاراکتر) را وارد کنید.",
          tone: "danger",
        });
        setPending(false);

        return;
      }

      const wrongPassword = passwordError(password);

      if (wrongPassword) {
        setNotice({ text: wrongPassword, tone: "danger" });
        setPending(false);

        return;
      }

      const result = await browserApi.auth.resetPassword({
        challengeToken,
        code,
        password,
        phone,
      });

      const destination = authDestination({
        requiresProfileCompletion: result.requiresProfileCompletion,
        returnUrl,
      });

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      setNotice({ text: signInRefusal(error, "code"), tone: "danger" });
      setPending(false);
    }
  }

  return {
    code,
    isPending,
    notice,
    password,
    /** What the new password must be. */
    passwordRule,
    phone,
    /** Reads the digits of any keyboard. */
    setCode: (typed: string) => setCode(sanitizeOtpCode(typed)),
    setPassword,
    /** Reads the digits of any keyboard. A number whose code was sent stays, because the code belongs to it. */
    setPhone: (typed: string) => {
      if (!challengeToken) setPhone(sanitizePhoneNumber(typed));
    },
    /** Back to the sign-in page, with the return address. */
    signInHref: signInHref(returnUrl),
    skippedCart,
    /** `phone`: the number is asked for. `code`: the code was sent, so the number is fixed. */
    step: challengeToken ? ("code" as const) : ("phone" as const),
    submit,
  };
}
