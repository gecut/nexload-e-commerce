"use client";

import { type RefObject, useCallback, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi } from "@/shared/lib/client";
import {
  MOBILE_ERROR_MESSAGES_FA,
  validateIranMobile,
} from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.feature.client";

import { authDestination } from "./_destination.util";
import { type SentCodes, useSentCode } from "./_sent-code.feature.client";
import { useSignInPending } from "./_sign-in-pending.feature.client";
import { codeRequestRefusal, signInRefusal } from "./_sign-in-refusal.util";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";
import { sanitizePhoneNumber } from "./phone-number.util";

/** The sign-in with a code from an SMS; the card owns it so a tab switch keeps the typed phone. */
export function useOtpSignIn({
  completeSignIn,
  returnUrl,
  sentCodesRef,
}: {
  completeSignIn: SignInCompletion["completeSignIn"];
  returnUrl: string | null;
  /** Keeps the codes for a sign-in that can be closed and opened again. */
  sentCodesRef?: RefObject<SentCodes>;
}) {
  const [step, setStep] = useState<"code" | "phone">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const { isPending, setPending, waitUntilLeft } = useSignInPending(useCallback(() => {
    setStep("phone");
    setCode("");
  }, []));

  const { ask, forget, secondsLeft, tokenFor } = useSentCode(
    (to) => browserApi.auth.requestOtp({ phone: to }),
    sentCodesRef,
  );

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
      await ask(phone);
      setCode("");
      setStep("code");
    } catch (error) {
      setNotice({ text: codeRequestRefusal(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(codeToVerify: string) {
    const challengeToken = tokenFor(phone);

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

      forget(phone);
      waitUntilLeft();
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
  }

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
    // The code of this number is checked at this moment, and the answer may already sign in.
    if (isPending) return;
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
    /** Reads the digits of any keyboard. A number whose code is on the way or was sent stays, because the code belongs to it. */
    setPhone: (typed: string) => {
      if (!isPending && step === "phone") setPhone(sanitizePhoneNumber(typed));
    },
    step,
    /** Sends the code that stands in the field. */
    verify: () => verifyCode(code),
  };
}

export type OtpSignIn = ReturnType<typeof useOtpSignIn>;
