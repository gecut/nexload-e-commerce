"use client";

import type { SkippedCartItem } from "@repo/contracts/cms";

import { InputOTP } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Lock as LockIcon } from "@solar-icons/react-perf/category/security/Linear";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

import { AuthField } from "./_auth-field";
import { authReturnParam, getSafeReturnUrl } from "./_auth-return-url";
import { AuthStatus } from "./_auth-status";
import { AuthSubmitButton } from "./_auth-submit-button";
import { PhoneField } from "./_phone-field";
import { SkippedCartNotice } from "./_skipped-cart-notice";

export function PasswordResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get(authReturnParam));

  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [skippedCart, setSkippedCart] = useState<{ destination: string; items: SkippedCartItem[] } | null>(null);

  function goTo(destination: string) {
    router.push(destination);
    router.refresh();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setPending(true);

    try {
      if (!challengeToken) {
        if (!phone || phone.length < 11) {
          setMessage("لطفاً شماره موبایل خود را به طور کامل وارد کنید.");
          setPending(false);

          return;
        }

        const result = await api.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setMessage("کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.");
        setPending(false);

        return;
      }

      const result = await api.auth.resetPassword({
        challengeToken,
        code,
        password,
        phone,
      });

      const destination = result.requiresProfileCompletion
        ? returnUrl
          ? `/auth/complete-profile?return=${encodeURIComponent(returnUrl)}`
          : "/auth/complete-profile"
        : returnUrl ?? "/profile";

      // The storefront reloads the merged cart from the server after navigation; skipped lines wait for «ادامه».
      if (result.skippedCartItems && result.skippedCartItems.length > 0) {
        setSkippedCart({ destination, items: result.skippedCartItems });

        return;
      }
      goTo(destination);
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  const canSubmit = challengeToken ? code.length === 6 && password.length >= 8 : phone.length === 11;

  if (skippedCart) {
    return <SkippedCartNotice items={skippedCart.items} onContinue={() => goTo(skippedCart.destination)} />;
  }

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
            <label className="block text-sm font-bold text-foreground" htmlFor="reset-otp-input">
              کد ۶ رقمی پیامک‌شده
            </label>
            <div className="flex justify-center" dir="ltr">
              <InputOTP
                autoFocus
                id="reset-otp-input"
                inputMode="numeric"
                isDisabled={pending}
                maxLength={6}
                onChange={setCode}
                value={code}
                variant="secondary"
              >
                <InputOTP.Group>
                  <InputOTP.Slot index={0} />
                  <InputOTP.Slot index={1} />
                  <InputOTP.Slot index={2} />
                  <InputOTP.Slot index={3} />
                  <InputOTP.Slot index={4} />
                  <InputOTP.Slot index={5} />
                </InputOTP.Group>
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
        <AuthStatus tone={challengeToken && !message.includes("خطا") ? "info" : "error"}>
          {message}
        </AuthStatus>
      ) : null}

      <div className="flex justify-center pt-2">
        <Link
          className="group flex items-center gap-1.5 text-xs font-bold text-muted transition-colors hover:text-foreground"
          href={
            returnUrl
              ? `/auth?return=${encodeURIComponent(returnUrl)}`
              : "/auth"
          }
        >
          <span>بازگشت به صفحه ورود</span>
          <ArrowLeftIcon className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </form>
  );
}
