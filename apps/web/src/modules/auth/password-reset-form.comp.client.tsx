"use client";

import { InputOTP, Label } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import type { StatusMessageTone } from "@/shared/ui";

import { authReturnParam, formatNumber, getSafeReturnUrl } from "@/shared/lib";
import { browserApi } from "@/shared/lib/client";
import { StatusMessage } from "@/shared/ui";
import { isValidIranMobile } from "@nexload-sdk/persian/mobile";

import { authDestination } from "./_destination.util";
import { OtpSlots } from "./_otp-slots.comp";
import { useSignInCompletion } from "./_sign-in-completion.hook.client";
import { signInRefusal } from "./_sign-in-refusal.util";
import { AuthField } from "./field.comp.client";
import { OTP_LENGTH } from "./otp-length.constants";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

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

        const result = await browserApi.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setMessage({
          text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.",
          tone: "info",
        });
        setPending(false);

        return;
      }

      if (code.length !== OTP_LENGTH || password.length < 8) {
        setMessage({
          text: "کد پیامک‌شده و رمز جدید (دست‌کم ۸ کاراکتر) را وارد کنید.",
          tone: "danger",
        });
        setPending(false);

        return;
      }

      const result = await browserApi.auth.resetPassword({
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
      setMessage({ text: signInRefusal(error, "code"), tone: "danger" });
      setPending(false);
    }
  }

  if (skippedCartNotice) return skippedCartNotice;

  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      <PhoneField
        disabled={Boolean(challengeToken) || pending}
        label="شماره موبایل"
        onChange={setPhone}
        value={phone}
      />

      {challengeToken ? (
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
            prefixIcon={<Lock className="size-5" />}
            size="lg"
          />
        </>
      ) : null}

      {message ? (
        <StatusMessage tone={message.tone}>{message.text}</StatusMessage>
      ) : null}

      <AuthSubmitButton
        isPending={pending}
        pendingLabel="در حال پردازش…"
        size="lg"
      >
        {challengeToken ? "ذخیره رمز جدید و ورود" : "دریافت کد تأیید"}
      </AuthSubmitButton>

      <div className="flex justify-center">
        <Link
          className="group type-caption text-muted pointer-fine:hover:text-foreground min-h-control-sm duration-fast ease-standard flex items-center gap-1.5 font-semibold transition-colors"
          href={
            returnUrl
              ? `/auth?return=${encodeURIComponent(returnUrl)}`
              : "/auth"
          }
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
