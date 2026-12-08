"use client";

import { match } from "ts-pattern";

import { Ltr, TextButton } from "@/shared/ui";

import { InlineNameForm } from "./_inline-name-form.comp.client";
import { useInlineSignInCompletion } from "./_inline-sign-in-completion.hook.client";
import { OtpForm } from "./_otp-form.comp.client";
import { useOtpSignIn } from "./_otp-sign-in.hook.client";
import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";

export type InlineSignInProps = {
  /** Runs once the visitor is signed in (and named); the page stays where it is. */
  onSignedIn: () => void;
};

/**
 * The SMS-code sign-in inside another flow's card: phone, then code, then the name when the profile
 * needs one. It renders no card, heading or brand panel of its own and never navigates, so the
 * caller's state stays in memory. It holds its own `<form>`s: do not render it inside a form.
 */
export function InlineSignIn({ onSignedIn }: InlineSignInProps) {
  const completion = useInlineSignInCompletion({ onSignedIn });
  const otp = useOtpSignIn({
    completeSignIn: completion.completeSignIn,
    returnUrl: null,
  });

  return match(completion.stage)
    .with({ kind: "otp" }, () => (
      <div className="grid gap-5">
        {otp.otpStep === "phone" ? (
          <p className="type-body text-muted">
            کد تأیید به این شماره پیامک می‌شود. اگر حساب نداشته باشید، با همین
            شماره ساخته می‌شود.
          </p>
        ) : (
          <p className="type-body text-muted">
            کد به{" "}
            <span className="text-foreground font-semibold tabular-nums">
              <Ltr>{otp.phone}</Ltr>
            </span>{" "}
            پیامک شد.{" "}
            <TextButton
              className="text-accent min-h-control-sm inline-flex cursor-pointer items-center font-semibold"
              isDisabled={otp.isOtpPending}
              onPress={otp.handleEditPhone}
              type="button"
            >
              ویرایش شماره
            </TextButton>
          </p>
        )}
        <OtpForm otp={otp} />
      </div>
    ))
    .with({ kind: "skipped-cart" }, ({ items }) => (
      <SkippedCartNotice
        items={items}
        onContinue={completion.continueAfterNotice}
      />
    ))
    .with({ kind: "name" }, () => (
      <InlineNameForm onSaved={completion.finish} />
    ))
    .exhaustive();
}
