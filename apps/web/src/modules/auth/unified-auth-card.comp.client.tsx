"use client";

import { useState } from "react";
import { match } from "ts-pattern";

import { authReturnParam, getSafeReturnUrl } from "@/shared/lib";
import { useAddressParam } from "@/shared/lib/client";
import { Ltr, TextButton } from "@/shared/ui";

import { AuthHeading } from "./_heading.comp";
import { OtpForm } from "./_otp-form.comp.client";
import { useOtpSignIn } from "./_otp-sign-in.hook.client";
import { PasswordForm } from "./_password-form.comp.client";
import { usePasswordSignIn } from "./_password-sign-in.hook.client";
import { useSignInCompletion } from "./_sign-in-completion.hook.client";

/** `otp`: the SMS code, the main path that also signs up. `password`: for a visitor who set one. */
type SignInMode = "otp" | "password";

const switchClassName =
  "text-accent inline-flex min-h-control-sm cursor-pointer items-center font-semibold";

/**
 * Sign-in or sign-up on one page. The SMS code leads; the password is one quiet switch away, not a
 * second tab of equal weight. The title follows the step, so the visitor always reads what to do now.
 */
export function UnifiedAuthCard() {
  const asked: SignInMode = useAddressParam("tab") === "password" ? "password" : "otp";
  const [chosen, setMode] = useState<SignInMode | null>(null);
  const mode = chosen ?? asked;
  const returnUrl = getSafeReturnUrl(useAddressParam(authReturnParam));

  const { completeSignIn, skippedCartNotice } = useSignInCompletion();
  // Both flows keep their state here, so switching back keeps what was typed.
  const otp = useOtpSignIn({ completeSignIn, returnUrl });
  const passwordSignIn = usePasswordSignIn({ completeSignIn, returnUrl });

  function switchTo(next: SignInMode) {
    setMode(next);
    otp.setOtpMessage(null);
    passwordSignIn.setPasswordMessage(null);
  }

  if (skippedCartNotice) return skippedCartNotice;

  return match(mode)
    .with("otp", () =>
      otp.otpStep === "phone" ? (
        <>
          <AuthHeading
            description="کد تأیید به این شماره پیامک می‌شود. اگر حساب نداشته باشید، با همین شماره ساخته می‌شود."
            title="ورود یا ثبت‌نام"
          />
          <div className="grid gap-6">
            <OtpForm otp={otp} />
            <p className="type-caption text-muted text-center">
              رمز عبور ساخته‌اید؟{" "}
              <TextButton
                className={switchClassName}
                onPress={() => switchTo("password")}
                type="button"
              >
                ورود با رمز عبور
              </TextButton>
            </p>
          </div>
        </>
      ) : (
        <>
          <AuthHeading
            description={
              <>
                کد به{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  <Ltr>{otp.phone}</Ltr>
                </span>{" "}
                پیامک شد.{" "}
                <TextButton
                  className={switchClassName}
                  isDisabled={otp.isOtpPending}
                  onPress={otp.handleEditPhone}
                  type="button"
                >
                  ویرایش شماره
                </TextButton>
              </>
            }
            title="کد تأیید را وارد کنید"
            // The code has just been sent: the moment takes the event colour.
          />
          <OtpForm otp={otp} />
        </>
      ),
    )
    .with("password", () => (
      <>
        <AuthHeading
          description="با شماره موبایل و رمزی که در حساب‌تان ساخته‌اید وارد شوید."
          title="ورود با رمز عبور"
        />
        <div className="grid gap-6">
          <PasswordForm passwordSignIn={passwordSignIn} returnUrl={returnUrl} />
          <p className="type-caption text-muted text-center">
            رمز ندارید؟{" "}
            <TextButton
              className={switchClassName}
              onPress={() => switchTo("otp")}
              type="button"
            >
              ورود با کد پیامکی
            </TextButton>
          </p>
        </div>
      </>
    ))
    .exhaustive();
}
