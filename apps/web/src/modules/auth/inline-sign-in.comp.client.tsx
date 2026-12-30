"use client";

import { match } from "ts-pattern";

import { Ltr } from "@/shared/ui";

import { EditPhoneButton } from "./_edit-phone-button.comp.client";
import { InlineNameForm } from "./_inline-name-form.comp.client";
import { OtpForm } from "./_otp-form.comp.client";
import { SkippedCartNotice } from "./_skipped-cart-notice.comp.client";
import { useInlineSignIn } from "./inline-sign-in.feature.client";

export type InlineSignInProps = {
  /** Runs when the visitor is signed in but still has a notice or the name before them: take a way back away. */
  onRecognised?: () => void;
  /** Runs once the visitor is signed in (and named); the page stays where it is. */
  onSignedIn: () => void;
  /** Keeps the codes when this can be closed and opened again. */
  sentCodesRef?: Parameters<typeof useInlineSignIn>[0]["sentCodesRef"];
};

/**
 * The SMS-code sign-in inside another flow's card: phone, then code, then the name when the profile
 * needs one. It renders no card, heading or brand panel of its own and never navigates, so the
 * caller's state stays in memory. It holds its own `<form>`s: do not render it inside a form.
 */
export function InlineSignIn({ onRecognised, onSignedIn, sentCodesRef }: InlineSignInProps) {
  const { continueAfterNotice, name, otp, stage } = useInlineSignIn({ onRecognised, onSignedIn, sentCodesRef });

  return match(stage)
    .with({ kind: "otp" }, () => (
      <div className="grid gap-5">
        {otp.step === "phone" ? (
          <p className="type-body text-muted">{otp.explanation}</p>
        ) : (
          <p className="type-body text-muted">
            کد به{" "}
            <span className="text-foreground font-semibold tabular-nums">
              <Ltr>{otp.phone}</Ltr>
            </span>{" "}
            پیامک شد.{" "}
            <EditPhoneButton isPending={otp.isPending} onEdit={otp.editPhone} />
          </p>
        )}
        <OtpForm otp={otp} />
      </div>
    ))
    .with({ kind: "skipped-cart" }, ({ items }) => (
      <SkippedCartNotice
        items={items}
        onContinue={continueAfterNotice}
      />
    ))
    .with({ kind: "name" }, () => (
      <InlineNameForm name={name} />
    ))
    .exhaustive();
}
