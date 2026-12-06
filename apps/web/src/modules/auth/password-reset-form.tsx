"use client";

import { InputOTP } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Lock as LockIcon } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import type { StatusMessageTone } from "@/shared/ui/status-message";

import { api, readableApiError } from "@/shared/lib/api.client";
import { authReturnParam, getSafeReturnUrl } from "@/shared/lib/auth-return-url";
import { formatNumber } from "@/shared/lib/format";
import { StatusMessage } from "@/shared/ui/status-message";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import { authDestination } from "./_auth-destination";
import { AuthField } from "./_auth-field";
import { AuthSubmitButton } from "./_auth-submit-button";
import { OTP_LENGTH } from "./_otp-length";
import { OtpSlots } from "./_otp-slots";
import { PhoneField } from "./_phone-field";
import { useSignInCompletion } from "./_use-sign-in-completion";

export function PasswordResetForm() {
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get(authReturnParam));

  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    tone: StatusMessageTone;
  } | null>(null);
  const { completeSignIn, skippedCartNotice } = useSignInCompletion();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      if (!challengeToken) {
        if (!isValidIranMobile(phone)) {
          setMessage({
            text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.",
            tone: "danger",
          });
          setPending(false);

          return;
        }

        const result = await api.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setMessage({
          text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.",
          tone: "info",
        });
        setPending(false);

        return;
      }

      const result = await api.auth.resetPassword({
        challengeToken,
        code,
        password,
        phone,
      });

      const destination = authDestination({
        requiresProfileCompletion: result.requiresProfileCompletion,
        returnUrl,
      });

      completeSignIn(destination, result.skippedCartItems);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
      setPending(false);
    }
  }

  const canSubmit = challengeToken
    ? code.length === OTP_LENGTH && password.length >= 8
    : isValidIranMobile(phone);

  if (skippedCartNotice) return skippedCartNotice;

  return (
    <form className="space-y-5" onSubmit={(event) => void submit(event)}>
      <PhoneField
        disabled={Boolean(challengeToken) || pending}
        label="شماره موبایل"
        onChange={setPhone}
        value={phone}
      />

      {challengeToken ? (
        <>
          <div className="space-y-2">
            <label
              className="type-body text-foreground block font-semibold"
              htmlFor="reset-otp-input"
            >
              کد {formatNumber(OTP_LENGTH)} رقمی پیامک‌شده
            </label>
            <div className="flex justify-center" dir="ltr">
              <InputOTP
                autoFocus
                id="reset-otp-input"
                inputMode="numeric"
                isDisabled={pending}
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
            description="رمز عبور باید حداقل ۸ کاراکتر باشد."
            inputProps={{
              autoComplete: "new-password",
              minLength: 8,
              onChange: (event) => setPassword(event.target.value),
              type: "password",
              value: password,
            }}
            isDisabled={pending}
            isRequired
            label="رمز عبور جدید"
            prefixIcon={<LockIcon className="size-4" />}
          />
        </>
      ) : null}

      <AuthSubmitButton
        isDisabled={!canSubmit}
        isPending={pending}
        pendingLabel="در حال پردازش…"
      >
        {challengeToken ? "ذخیره رمز جدید و ورود" : "دریافت کد تأیید"}
      </AuthSubmitButton>

      {message ? (
        <StatusMessage tone={message.tone}>{message.text}</StatusMessage>
      ) : null}

      <div className="flex justify-center pt-2">
        <Link
          className="group type-label text-muted hover:text-foreground min-h-control-sm flex items-center gap-1.5 transition-colors"
          href={
            returnUrl
              ? `/auth?return=${encodeURIComponent(returnUrl)}`
              : "/auth"
          }
        >
          <span>بازگشت به صفحه ورود</span>
          <ArrowLeftIcon className="duration-base size-4 transition-transform motion-safe:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </form>
  );
}
