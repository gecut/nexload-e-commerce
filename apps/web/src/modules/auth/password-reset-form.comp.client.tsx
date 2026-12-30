"use client";

import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";

import { HiddenUsername, Ltr, StatusMessage, TextButton } from "@/shared/ui";

import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";
import { AuthCodeField } from "./code-field.comp.client";
import { AuthField } from "./field.comp.client";
import { passwordLength } from "./password-length.constants";
import { type PasswordReset, usePasswordResetForm } from "./password-reset-form.feature.client";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function PasswordResetForm() {
  const reset = usePasswordResetForm();

  if (reset.skippedCart) {
    return <SkippedCartNotice items={reset.skippedCart.items} onContinue={reset.skippedCart.proceed} />;
  }

  return <PasswordResetSteps reset={reset} />;
}

/** The phone number, then its code with the new password; exported for its render test. */
export function PasswordResetSteps({ reset }: { reset: PasswordReset }) {
  const {
    code,
    codeError,
    editPhone,
    isPending,
    notice,
    password,
    passwordRule,
    phone,
    resendCode,
    secondsLeft,
    setCode,
    setPassword,
    setPhone,
    signInHref,
    step,
    submit,
  } = reset;
  const isCodeSent = step === "code";

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {isCodeSent ? (
        <>
          <p className="type-body text-muted">
            کد به{" "}
            <span className="text-foreground font-semibold tabular-nums">
              <Ltr>{phone}</Ltr>
            </span>{" "}
            پیامک شد.{" "}
            <TextButton
              className="text-accent min-h-control-sm inline-flex cursor-pointer items-center font-semibold"
              isDisabled={isPending}
              onPress={editPhone}
              type="button"
            >
              ویرایش شماره
            </TextButton>
          </p>
          <HiddenUsername value={phone} />
          <AuthCodeField
            code={code}
            countdown={secondsLeft}
            error={codeError}
            id="reset-otp-input"
            isLabelVisible
            isPending={isPending}
            onChange={setCode}
            onResend={() => void resendCode()}
          />

          <AuthField
            description={passwordRule}
            inputProps={{
              autoComplete: "new-password",
              minLength: passwordLength.min,
              onChange: (event) => setPassword(event.target.value),
              type: "password",
              value: password,
            }}
            isDisabled={isPending}
            isRequired
            label="رمز عبور جدید"
            prefixIcon={<Lock className="size-5" />}
            size="lg"
          />
        </>
      ) : (
        <PhoneField
          disabled={isPending}
          label="شماره موبایل"
          onChange={setPhone}
          value={phone}
        />
      )}

      {notice ? (
        <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage>
      ) : null}

      <AuthSubmitButton
        isPending={isPending}
        pendingLabel="در حال پردازش…"
        size="lg"
      >
        {isCodeSent ? "ذخیره رمز جدید و ورود" : "دریافت کد تأیید"}
      </AuthSubmitButton>

      <div className="flex justify-center">
        <Link
          className="group type-caption text-muted pointer-fine:hover:text-foreground min-h-control-sm duration-fast ease-standard flex items-center gap-1.5 font-semibold transition-colors"
          href={signInHref}
        >
          <ArrowRight
            aria-hidden="true"
            className="duration-base ease-standard size-4 transition-transform motion-safe:pointer-fine:group-hover:translate-x-0.5"
          />
          <span>بازگشت به صفحه ورود</span>
        </Link>
      </div>
    </form>
  );
}
