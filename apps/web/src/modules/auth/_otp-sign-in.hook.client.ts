"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { browserApi, readableApiError } from "@/shared/lib/client";
import {
  MOBILE_ERROR_MESSAGES_FA,
  validateIranMobile,
} from "@nexload-sdk/persian/mobile";

import type { SignInCompletion } from "./_sign-in-completion.hook.client";

import { authDestination } from "./_destination.util";
import { signInRefusal } from "./_sign-in-refusal.util";
import { OTP_LENGTH } from "./otp-length.constants";

const OTP_COUNTDOWN_SECONDS = 120;

/** The OTP sign-in state; the card owns it so a tab switch keeps the typed phone. */
export function useOtpSignIn({
  completeSignIn,
  returnUrl,
}: {
  completeSignIn: SignInCompletion["completeSignIn"];
  returnUrl: string | null;
}) {
  const [otpStep, setOtpStep] = useState<"phone" | "verify">("phone");
  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(OTP_COUNTDOWN_SECONDS);
  const [isOtpPending, setIsOtpPending] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Countdown timer effect
  useEffect(() => {
    if (otpStep === "verify" && countdown > 0) {
      countdownTimerRef.current = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1_000);
    }

    return () => {
      if (countdownTimerRef.current) {
        clearTimeout(countdownTimerRef.current);
      }
    };
  }, [otpStep, countdown]);

  // Request OTP Handler
  async function handleRequestOtp(event?: React.FormEvent<HTMLFormElement>) {
    if (event) event.preventDefault();

    // The SDK's own rule and message: it also accepts 9xxxxxxxxx and +98.
    const mobile = validateIranMobile(phone);

    if (!mobile.ok) {
      setOtpMessage(MOBILE_ERROR_MESSAGES_FA[mobile.reason]);

      return;
    }

    setOtpMessage(null);
    setIsOtpPending(true);

    try {
      const result = await browserApi.auth.requestOtp({ phone });
      setChallengeToken(result.challengeToken);
      setCode("");
      setCountdown(OTP_COUNTDOWN_SECONDS);
      setOtpStep("verify");
    } catch (error) {
      setOtpMessage(readableApiError(error));
    } finally {
      setIsOtpPending(false);
    }
  }

  // Verify OTP Handler
  const handleVerifyOtp = useCallback(
    async (codeToVerify: string) => {
      if (!challengeToken || isOtpPending) return;

      if (codeToVerify.length !== OTP_LENGTH) {
        setOtpMessage("کد پیامک‌شده را کامل وارد کنید.");

        return;
      }

      setOtpMessage(null);
      setIsOtpPending(true);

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
        setOtpMessage(signInRefusal(error, "code"));
        setIsOtpPending(false);
      }
    },
    [challengeToken, phone, isOtpPending, completeSignIn, returnUrl],
  );

  // Auto-submit OTP when the last digit is typed
  function handleCodeChange(newCode: string) {
    setCode(newCode);
    if (newCode.length === OTP_LENGTH && !isOtpPending) {
      void handleVerifyOtp(newCode);
    }
  }

  // Resend OTP Handler
  async function handleResendOtp() {
    if (countdown > 0 || isOtpPending) return;
    await handleRequestOtp();
  }

  // Return to Phone Input Step
  function handleEditPhone() {
    setOtpStep("phone");
    setCode("");
    setOtpMessage(null);
  }

  return {
    code,
    countdown,
    handleCodeChange,
    handleEditPhone,
    handleRequestOtp,
    handleResendOtp,
    handleVerifyOtp,
    isOtpPending,
    otpMessage,
    otpStep,
    phone,
    setOtpMessage,
    setPhone,
  };
}

export type OtpSignIn = ReturnType<typeof useOtpSignIn>;
