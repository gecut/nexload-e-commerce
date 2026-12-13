"use client";

import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";

import { StatusRegion } from "@/shared/ui";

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
    <form className="grid gap-5" onSubmit={(e) => void handlePasswordLogin(e)}>
      <PhoneField
        disabled={isPasswordPending}
        label="شماره موبایل"
        onChange={setPasswordPhone}
        value={passwordPhone}
      />

      <div className="grid">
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
          prefixIcon={<Lock className="size-5" />}
          size="lg"
        />
        {/* The way out of a forgotten password sits at the field it is about, not in a second
            row of centred links under the button. */}
        <div className="flex justify-end">
          <Link
            className="text-muted pointer-fine:hover:text-foreground type-caption min-h-control-sm duration-fast ease-standard inline-flex items-center font-semibold transition-colors"
            href={
              returnUrl
                ? `/auth/reset-password?return=${encodeURIComponent(returnUrl)}`
                : "/auth/reset-password"
            }
          >
            رمز را فراموش کرده‌اید؟
          </Link>
        </div>
        <StatusRegion
          className={passwordMessage ? "mt-3" : undefined}
          message={
            passwordMessage ? { text: passwordMessage, tone: "danger" } : null
          }
        />
      </div>

      <AuthSubmitButton
        isPending={isPasswordPending}
        pendingLabel="در حال ورود…"
        size="lg"
      >
        ورود به حساب
      </AuthSubmitButton>
    </form>
  );
}
