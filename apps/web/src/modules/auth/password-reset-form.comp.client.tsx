"use client";

import { InputOTP, Label } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import { StatusMessage } from "@/shared/ui";

import { OtpSlots } from "./_otp-slots.comp";
import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";
import { AuthField } from "./field.comp.client";
import { OTP_LENGTH } from "./otp-length.constants";
import { passwordLength } from "./password-length.constants";
import { usePasswordResetForm } from "./password-reset-form.feature.client";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export function PasswordResetForm() {
  const {
    code,
    isPending,
    notice,
    password,
    passwordRule,
    phone,
    setCode,
    setPassword,
    setPhone,
    signInHref,
    skippedCart,
    step,
    submit,
  } = usePasswordResetForm();
  const isCodeSent = step === "code";

  if (skippedCart) {
    return <SkippedCartNotice items={skippedCart.items} onContinue={skippedCart.proceed} />;
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <PhoneField
        disabled={isCodeSent || isPending}
        label="شماره موبایل"
        onChange={setPhone}
        value={phone}
      />

      {isCodeSent ? (
        <>
          <div className="grid gap-2">
            {/* The field label the phone and password fields wear, so the three read as one form. */}
            <Label htmlFor="reset-otp-input">
              کد {formatNumber(OTP_LENGTH)} رقمی پیامک‌شده
            </Label>
            <div className="flex justify-center" dir="ltr">
              <InputOTP
                autoFocus
                id="reset-otp-input"
                inputMode="numeric"
                isDisabled={isPending}
                maxLength={OTP_LENGTH}
                onChange={setCode}
                value={code}
                variant="secondary"
              >
                <OtpSlots />
              </InputOTP>
            </div>
          </div>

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
      ) : null}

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
