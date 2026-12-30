"use client";

import { match } from "ts-pattern";

import { Ltr, TextButton } from "@/shared/ui";

import { AuthHeading } from "./_heading.comp";
import { OtpForm } from "./_otp-form.comp.client";
import { PasswordForm } from "./_password-form.comp.client";
import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";
import { useUnifiedAuthCard } from "./unified-auth-card.feature.client";

const switchClassName =
  "text-accent inline-flex min-h-control-sm cursor-pointer items-center font-semibold";

/**
 * Sign-in or sign-up on one page. The SMS code leads; the password is one quiet switch away, not a
 * second tab of equal weight. The title follows the step, so the visitor always reads what to do now.
 */
export function UnifiedAuthCard() {
  const { canSwitch, mode, otp, passwordSignIn, skippedCart, switchTo } = useUnifiedAuthCard();

  if (skippedCart) {
    return <SkippedCartNotice items={skippedCart.items} onContinue={skippedCart.proceed} />;
  }

  return match(mode)
    .with("otp", () =>
      otp.step === "phone" ? (
        <>
          <AuthHeading
            description={otp.explanation}
            title="ورود یا ثبت‌نام"
          />
          <div className="grid gap-6">
            <OtpForm otp={otp} />
            <p className="type-caption text-muted text-center">
              رمز عبور ساخته‌اید؟{" "}
              <TextButton
                className={switchClassName}
                isDisabled={!canSwitch}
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
                  isDisabled={otp.isPending}
                  onPress={otp.editPhone}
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
          <PasswordForm passwordSignIn={passwordSignIn} />
          <p className="type-caption text-muted text-center">
            رمز ندارید؟{" "}
            <TextButton
              className={switchClassName}
              isDisabled={!canSwitch}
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
