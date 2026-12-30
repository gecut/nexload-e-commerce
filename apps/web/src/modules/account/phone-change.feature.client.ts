"use client";

import { useState } from "react";
import { match } from "ts-pattern";

import { OTP_LENGTH, sanitizeOtpCode, sanitizePhoneNumber, useResendTimer } from "@/modules/auth/features";
import { browserApi } from "@/shared/lib/client";

import type { IdentityCode } from "./_identity-code.feature.client";

import {
  type ChangeErrors,
  currentPasswordError,
  identityCodeError,
  newPhoneError,
  type ProofKind,
  refusedChange,
} from "./_change.util";
import { type PhoneChangeStep, turnAfterRefusal } from "./_phone-change.util";
import { useSingleRun } from "./_single-run.feature.client";

const INCOMPLETE_CODE = "کد پیامک‌شده را کامل وارد کنید.";

export type PhoneChangeOptions = {
  currentPhone: string;
  hasPassword: boolean;
  identity: IdentityCode;
  onChanged: (phone: string) => void;
};

/** The number is checked before the proof is asked for, so a typing mistake never costs a code. */
export function useAccountPhoneChange({
  currentPhone,
  hasPassword,
  identity,
  onChanged,
}: PhoneChangeOptions) {
  const [step, setStep] = useState<PhoneChangeStep>("details");
  const [proofKind, setProofKind] = useState<ProofKind>(
    hasPassword ? "password" : "code",
  );
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [identityCode, setIdentityCode] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [errors, setErrors] = useState<ChangeErrors>({});
  const { secondsLeft, start } = useResendTimer();
  const { isPending, run } = useSingleRun();

  /** `tried` is what the shop refused: the proof of the member, or the code to the new number. */
  function refuse(error: unknown, tried: ProofKind = proofKind) {
    const refusal = refusedChange(error, tried);
    const turn = turnAfterRefusal(refusal, proofKind);

    setErrors({ [refusal.place]: refusal.text });
    if (refusal.isProofSpent) identity.forget();
    if (!turn.keepsIdentityCode) setIdentityCode("");
    if (refusal.place === "code") setConfirmCode("");
    if (turn.step) setStep(turn.step);
  }

  async function sendIdentityCode() {
    setErrors({});
    await run(
      async () => {
        await identity.send();
        setIdentityCode("");
        setStep("identity");
      },
      (error) => setErrors({ form: identityCodeError(error) }),
    );
  }

  /** Shows the proof and asks for the code to the new number. */
  async function requestChange(code: string) {
    setErrors({});
    await run(async () => {
      await browserApi.auth.requestPhoneChange({
        phone,
        proof:
          proofKind === "password"
            ? { kind: "password", password }
            : { code, kind: "code" },
      });
      if (proofKind === "code") {
        // The code is used up from here on: another number, or another code, needs a new proof.
        identity.forget();
        setIdentityCode("");
      }
      setConfirmCode("");
      start();
      setStep("confirm");
    }, (error) => refuse(error));
  }

  async function submitDetails() {
    const phoneError = newPhoneError(phone, currentPhone);
    const proofError =
      proofKind === "password" ? currentPasswordError(password) : null;

    if (phoneError || proofError) {
      setErrors({
        ...(phoneError ? { phone: phoneError } : {}),
        ...(proofError ? { proof: proofError } : {}),
      });

      return;
    }
    // After a refused number the proof in hand is still good, so no second code is sent.
    if (proofKind === "password" || identityCode.length === OTP_LENGTH)
      await requestChange(identityCode);
    else await sendIdentityCode();
  }

  async function submitIdentityCode(code: string) {
    if (code.length === OTP_LENGTH) await requestChange(code);
    else setErrors({ proof: INCOMPLETE_CODE });
  }

  async function submitConfirmCode(code: string) {
    if (code.length !== OTP_LENGTH) {
      setErrors({ code: INCOMPLETE_CODE });

      return;
    }
    setErrors({});
    await run(
      async () =>
        onChanged(
          (await browserApi.auth.confirmPhoneChange({ code, phone })).phone,
        ),
      (error) => refuse(error, "code"),
    );
  }

  return {
    confirmCode,
    confirmSecondsLeft: secondsLeft,
    /** Back to the number, from either code. */
    editPhone() {
      setErrors({});
      setStep("details");
    },
    errors,
    identityCode,
    isPending,
    password,
    phone,
    proofKind,
    /** The code to the new number needs a proof again. A password is still in hand; a used code is not. */
    resendConfirmCode: () =>
      proofKind === "password" ? requestChange("") : sendIdentityCode(),
    resendIdentityCode: sendIdentityCode,
    setPassword,
    /** Reads the digits of any keyboard. */
    setPhone: (typed: string) => setPhone(sanitizePhoneNumber(typed)),
    step,
    submit: () =>
      match(step)
        .with("details", submitDetails)
        .with("identity", () => submitIdentityCode(identityCode))
        .with("confirm", () => submitConfirmCode(confirmCode))
        .exhaustive(),
    /** Reads the digits of any keyboard. A complete code sends itself. */
    typeConfirmCode(typed: string) {
      const code = sanitizeOtpCode(typed);

      setConfirmCode(code);
      if (code.length === OTP_LENGTH) void submitConfirmCode(code);
    },
    /** The same for the code to the current number. */
    typeIdentityCode(typed: string) {
      const code = sanitizeOtpCode(typed);

      setIdentityCode(code);
      if (code.length === OTP_LENGTH) void submitIdentityCode(code);
    },
    switchToCodeProof() {
      setErrors({});
      setPassword("");
      setProofKind("code");
    },
  };
}

export type PhoneChange = ReturnType<typeof useAccountPhoneChange>;
