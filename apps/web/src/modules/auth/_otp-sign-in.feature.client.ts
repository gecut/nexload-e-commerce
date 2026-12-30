"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";
import {
  MOBILE_ERROR_MESSAGES_FA,
  validateIranMobile,
} from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.feature.client";

import { authDestination } from "./_destination.util";
import { signInRefusal } from "./_sign-in-refusal.util";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { sanitizePhoneNumber } from "./phone-number.util";

const OTP_COUNTDOWN_SECONDS = 120;

/** The sign-in with a code from an SMS; the card owns it so a tab switch keeps the typed phone. */
export function useOtpSignIn({
  completeSignIn,
  returnUrl,
}: {
  completeSignIn: SignInCompletion["completeSignIn"];
  returnUrl: string | null;
}) {
  const [step, setStep] = useState<"code" | "phone">("phone");
  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(OTP_COUNTDOWN_SECONDS);
  const [isPending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Countdown timer effect
  useEffect(() => {
    if (step === "code" && secondsLeft > 0) {
      countdownTimerRef.current = setTimeout(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1_000);
    }

    return () => {
      if (countdownTimerRef.current) {
        clearTimeout(countdownTimerRef.current);
      }
    };
  }, [step, secondsLeft]);

  async function requestCode() {
    if (isPending) return;

    // The SDK's own rule and message: it also accepts 9xxxxxxxxx and +98.
    const mobile = validateIranMobile(phone);

    if (!mobile.ok) {
      setNotice({ text: MOBILE_ERROR_MESSAGES_FA[mobile.reason], tone: "danger" });

      return;
    }

    setNotice(null);
    setPending(true);

    try {
      const result = await browserApi.auth.requestOtp({ phone });
      setChallengeToken(result.challengeToken);
      setCode("");
      setSecondsLeft(OTP_COUNTDOWN_SECONDS);
      setStep("code");
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  const verifyCode = useCallback(
    async (codeToVerify: string) => {
      if (!challengeToken || isPending) return;

      if (codeToVerify.length !== OTP_LENGTH) {
        setNotice({ text: "کد پیامک‌شده را کامل وارد کنید.", tone: "danger" });

        return;
      }

      setNotice(null);
      setPending(true);

      try {
        const result = await browserApi.auth.verifyOtp({
          challengeToken,
          code: codeToVerify,
          phone,
        });

        const destination = authDestination({
          requiresProfileCompletion:
            result.isNewCustomer || result.requiresProfileCompletion,
          returnUrl,
        });

        completeSignIn(destination, result.skippedCartItems);
      } catch (error) {
        setNotice({ text: signInRefusal(error, "code"), tone: "danger" });
        setPending(false);
      }
    },
    [challengeToken, phone, isPending, completeSignIn, returnUrl],
  );

  /** Reads the digits of any keyboard. The last one sends the code by itself. */
  function changeCode(typed: string) {
    const newCode = sanitizeOtpCode(typed);

    setCode(newCode);
    if (newCode.length === OTP_LENGTH && !isPending) {
      void verifyCode(newCode);
    }
  }

  async function resendCode() {
    if (secondsLeft > 0 || isPending) return;
    await requestCode();
  }

  function editPhone() {
    setStep("phone");
    setCode("");
    setNotice(null);
  }

  return {
    changeCode,
    clearNotice: () => setNotice(null),
    code,
    /** Back to the phone number, which stays as it was typed. */
    editPhone,
    /** What the code is for, to read before the first press: the same number also makes an account. */
    explanation: "کد تأیید به این شماره پیامک می‌شود. اگر حساب نداشته باشید، با همین شماره ساخته می‌شود.",
    isPending,
    notice,
    phone,
    requestCode,
    resendCode,
    /** Seconds until another code may be asked for. */
    secondsLeft,
    /** Reads the digits of any keyboard. */
    setPhone: (typed: string) => setPhone(sanitizePhoneNumber(typed)),
    step,
    /** Sends the code that stands in the field. */
    verify: () => verifyCode(code),
  };
}

export type OtpSignIn = ReturnType<typeof useOtpSignIn>;
