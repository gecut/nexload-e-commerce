"use client";

import { useState } from "react";

import { OTP_LENGTH, sanitizeOtpCode } from "@/modules/auth/features";
import { browserApi } from "@/shared/lib/client";

import type { IdentityCode } from "./_identity-code.feature.client";

import {
  type ChangeErrors,
  currentPasswordError,
  identityCodeError,
  newPasswordError,
  newPasswordRule,
  type ProofKind,
  refusedChange,
} from "./_change.util";
import { useSingleRun } from "./_single-run.feature.client";

/** `request`: the offer to send a code, before a code proof. `change`: the proof and the new password in one form. */
export type PasswordChangeStep = "change" | "request";

export type PasswordChangeOptions = {
  hasPassword: boolean;
  identity: IdentityCode;
  onChanged: () => void;
};

/** Changes the password, or sets the first one of a customer who signs in with codes. */
export function useAccountPasswordChange({
  hasPassword,
  identity,
  onChanged,
}: PasswordChangeOptions) {
  const [proofKind, setProofKind] = useState<ProofKind>(
    hasPassword ? "password" : "code",
  );
  const [step, setStep] = useState<PasswordChangeStep>(
    hasPassword ? "change" : "request",
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<ChangeErrors>({});
  const { isPending, run } = useSingleRun();

  async function sendCode() {
    setErrors({});
    await run(
      async () => {
        await identity.send();
        setCode("");
        setProofKind("code");
        setStep("change");
      },
      (error) => setErrors({ form: identityCodeError(error) }),
    );
  }

  function proofError(): string | null {
    if (proofKind === "password") return currentPasswordError(currentPassword);

    return code.length === OTP_LENGTH
      ? null
      : "کد پیامک‌شده را کامل وارد کنید.";
  }

  async function submitChange() {
    const proof = proofError();
    const password = newPasswordError(newPassword);

    if (proof || password) {
      setErrors({
        ...(password ? { newPassword: password } : {}),
        ...(proof ? { proof } : {}),
      });

      return;
    }
    setErrors({});
    await run(
      async () => {
        await browserApi.auth.changePassword({
          newPassword,
          proof:
            proofKind === "password"
              ? { kind: "password", password: currentPassword }
              : { code, kind: "code" },
        });
        if (proofKind === "code") identity.forget();
        onChanged();
      },
      (error) => {
        const { place, text } = refusedChange(error, proofKind);

        setErrors({ [place]: text });
        if (place === "proof") setCode("");
      },
    );
  }

  return {
    code,
    currentPassword,
    errors,
    isPending,
    newPassword,
    /** What the new password must be. */
    newPasswordRule,
    proofKind,
    sendCode,
    /** Reads the digits of any keyboard. */
    setCode: (typed: string) => setCode(sanitizeOtpCode(typed)),
    setCurrentPassword,
    setNewPassword,
    step,
    submit: () => (step === "request" ? sendCode() : submitChange()),
  };
}

export type PasswordChange = ReturnType<typeof useAccountPasswordChange>;
