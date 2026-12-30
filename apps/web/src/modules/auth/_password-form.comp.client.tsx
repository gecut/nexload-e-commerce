"use client";

import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";

import { StatusRegion, useReturnedFocus } from "@/shared/ui";

import type { PasswordSignIn } from "./_password-sign-in.feature.client";

import { AuthField } from "./field.comp.client";
import { passwordLength } from "./password-length.constants";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export type PasswordFormProps = {
  /** The password state from `usePasswordSignIn`; the card owns it. */
  passwordSignIn: PasswordSignIn;
};

export function PasswordForm({ passwordSignIn }: PasswordFormProps) {
  const {
    isPending,
    notice,
    password,
    phone,
    resetHref,
    setPassword,
    setPhone,
    signIn,
  } = passwordSignIn;

  const form = useReturnedFocus<HTMLFormElement>(isPending);

  return (
    <form
      className="grid gap-5"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        void signIn();
      }}
    >
      <PhoneField
        disabled={isPending}
        label="شماره موبایل"
        onChange={setPhone}
        value={phone}
      />

      <div className="grid">
        <AuthField
          inputProps={{
            autoComplete: "current-password",
            dir: "ltr",
            minLength: passwordLength.min,
            onChange: (e) => setPassword(e.target.value),
            type: "password",
            value: password,
          }}
          isDisabled={isPending}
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
            href={resetHref}
          >
            رمز را فراموش کرده‌اید؟
          </Link>
        </div>
        <StatusRegion
          className={notice ? "mt-3" : undefined}
          message={notice}
        />
      </div>

      <AuthSubmitButton
        isPending={isPending}
        pendingLabel="در حال ورود…"
        size="lg"
      >
        ورود به حساب
      </AuthSubmitButton>
    </form>
  );
}
