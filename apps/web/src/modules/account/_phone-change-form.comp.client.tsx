"use client";

import { Form } from "@heroui/react";
import { match } from "ts-pattern";

import { AuthCodeField, PhoneField } from "@/modules/auth";
import { formatMobile } from "@/shared/lib";
import { Ltr, TextButton } from "@/shared/ui";

import type { PhoneChange } from "./phone-change.feature.client";

import { ChangeActions } from "./_change-actions.comp.client";
import { PasswordProof } from "./_password-proof.comp.client";
import { useStepFocus } from "./_step-focus.hook.client";

export type PhoneChangeFormProps = {
  change: PhoneChange;
  currentPhone: string;
  /** Seconds until another code can go to the current number. */
  identitySecondsLeft: number;
  onCancel: () => void;
};

/** The steps of a phone change: the new number with its proof, then a code to that number. */
export function PhoneChangeForm({
  change,
  currentPhone,
  identitySecondsLeft,
  onCancel,
}: PhoneChangeFormProps) {
  const { errors, isPending, step } = change;
  const fields = useStepFocus({ errors, isPending, step });
  const usesPassword = change.proofKind === "password";

  return (
    <Form
      aria-label="تغییر شماره موبایل"
      onSubmit={(event) => {
        event.preventDefault();
        void change.submit();
      }}
      validationBehavior="aria"
    >
      <div className="grid gap-5" ref={fields} tabIndex={-1}>
        <div
          className="step-enter grid gap-5"
          data-direction={step === "details" ? "back" : "forward"}
          key={step}
        >
          {match(step)
            .with("details", () => (
              <>
                <PhoneField
                  disabled={isPending}
                  error={errors.phone}
                  label="شماره تازه"
                  name="new-phone"
                  onChange={change.setPhone}
                  value={change.phone}
                />
                {usesPassword ? (
                  <PasswordProof
                    error={errors.proof}
                    isPending={isPending}
                    onChange={change.setPassword}
                    onForgotten={change.switchToCodeProof}
                    value={change.password}
                  />
                ) : (
                  <p className="type-body text-muted">
                    دو کد می‌فرستیم: اول به شماره فعلی (
                    <Ltr>{formatMobile(currentPhone)}</Ltr>)، بعد به شماره تازه.
                  </p>
                )}
              </>
            ))
            .with("identity", () => (
              <>
                <p className="type-body text-muted">
                  کد به شماره فعلی شما (<Ltr>{formatMobile(currentPhone)}</Ltr>) پیامک شد. بعد
                  از آن، کد دوم به شماره تازه می‌رود.
                </p>
                <AuthCodeField
                  code={change.identityCode}
                  countdown={identitySecondsLeft}
                  error={errors.proof ?? null}
                  id="phone-identity-code"
                  isPending={isPending}
                  onChange={change.typeIdentityCode}
                  onResend={() => void change.resendIdentityCode()}
                />
              </>
            ))
            .with("confirm", () => (
              <>
                <p className="type-body text-muted">
                  کد به شماره تازه (<Ltr>{change.phone}</Ltr>) پیامک شد.{" "}
                  <TextButton
                    className="text-accent min-h-control-sm inline-flex items-center font-semibold"
                    isDisabled={isPending}
                    onPress={change.editPhone}
                    type="button"
                  >
                    ویرایش شماره
                  </TextButton>
                </p>
                <AuthCodeField
                  code={change.confirmCode}
                  countdown={change.confirmSecondsLeft}
                  error={errors.code ?? null}
                  id="phone-confirm-code"
                  isPending={isPending}
                  onChange={change.typeConfirmCode}
                  onResend={() => void change.resendConfirmCode()}
                />
              </>
            ))
            .exhaustive()}
        </div>
        {/* Outside of the step, so its live region stays in the page while the steps change. */}
        <ChangeActions
          error={errors.form}
          isPending={isPending}
          onCancel={onCancel}
          pendingLabel={
            step === "details" ? "در حال ارسال کد…" : "در حال بررسی کد…"
          }
        >
          {match(step)
            .with("details", () => "ارسال کد")
            .with("identity", () => "تأیید و ادامه")
            .with("confirm", () => "تأیید و تغییر شماره")
            .exhaustive()}
        </ChangeActions>
      </div>
    </Form>
  );
}
