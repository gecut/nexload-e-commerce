"use client";

import { Lock as LockIcon } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";

import { StatusRegion } from "@/shared/ui";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import type { PasswordSignIn } from "./_password-sign-in.hook.client";

import { AuthField } from "./field.comp.client";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export type PasswordFormProps = {
  /** The password state from `usePasswordSignIn`; the card owns it. */
  passwordSignIn: PasswordSignIn;
  returnUrl: string | null;
};

export function PasswordForm({ passwordSignIn, returnUrl }: PasswordFormProps) {
  const {
    handlePasswordLogin,
    isPasswordPending,
    password,
    passwordMessage,
    passwordPhone,
    setPassword,
    setPasswordPhone,
  } = passwordSignIn;

  return (
    <form className="space-y-4" onSubmit={(e) => void handlePasswordLogin(e)}>
      <PhoneField
        disabled={isPasswordPending}
        label="شماره موبایل"
        onChange={setPasswordPhone}
        value={passwordPhone}
      />

      <AuthField
        inputProps={{
          autoComplete: "current-password",
          dir: "ltr",
          minLength: 8,
          onChange: (e) => setPassword(e.target.value),
          type: "password",
          value: password,
        }}
        isDisabled={isPasswordPending}
        isRequired
        label="رمز عبور"
        prefixIcon={<LockIcon className="size-4" />}
      />

      <AuthSubmitButton
        isDisabled={!isValidIranMobile(passwordPhone) || password.length < 8}
        isPending={isPasswordPending}
        pendingLabel="در حال ورود…"
      >
        ورود به حساب
      </AuthSubmitButton>

      <StatusRegion
        message={passwordMessage ? { text: passwordMessage, tone: "danger" } : null}
      />

      <div className="flex justify-center pt-2">
        <Link
          className="text-accent type-label min-h-control-sm inline-flex items-center transition-colors hover:underline"
          href={
            returnUrl
              ? `/auth/reset-password?return=${encodeURIComponent(returnUrl)}`
              : "/auth/reset-password"
          }
        >
          رمز عبور را فراموش کرده‌ام
        </Link>
      </div>
    </form>
  );
}
