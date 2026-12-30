"use client";

import { Form } from "@heroui/react";
import { Lock } from "@solar-icons/react-perf/category/security/Linear";

import { AuthCodeField, AuthField } from "@/modules/auth";
import { formatMobile } from "@/shared/lib";
import { Ltr } from "@/shared/ui";

import type { PasswordChange } from "./password-change.feature.client";

import { ChangeActions } from "./_change-actions.comp.client";
import { PasswordProof } from "./_password-proof.comp.client";
import { useStepFocus } from "./_step-focus.hook.client";

export type PasswordChangeFormProps = {
  change: PasswordChange;
  currentPhone: string;
  hasPassword: boolean;
  /** Seconds until another code can go to the current number. */
  identitySecondsLeft: number;
  onCancel: () => void;
};

/** The proof and the new password in one form; without a password, the offer of a code comes first. */
export function PasswordChangeForm({
  change,
  currentPhone,
  hasPassword,
  identitySecondsLeft,
  onCancel,
}: PasswordChangeFormProps) {
  const { errors, isPending, proofKind, step } = change;
  const fields = useStepFocus({
    errors,
    isPending,
    step: `${step}-${proofKind}`,
  });

  return (
    <Form
      aria-label={hasPassword ? "تغییر رمز عبور" : "تعیین رمز عبور"}
      onSubmit={(event) => {
        event.preventDefault();
        void change.submit();
      }}
      validationBehavior="aria"
    >
      <div className="grid gap-5" ref={fields} tabIndex={-1}>
        <div
          className="step-enter grid gap-5"
          data-direction="forward"
          key={`${step}-${proofKind}`}
        >
          {step === "request" ? (
            <p className="type-body text-muted">
              یک کد به شماره شما (<Ltr>{formatMobile(currentPhone)}</Ltr>) می‌فرستیم تا مطمئن
              شویم خودتان هستید. بعد رمز را تعیین می‌کنید.
            </p>
          ) : (
            <>
              {proofKind === "password" ? (
                <PasswordProof
                  error={errors.proof}
                  isPending={isPending}
                  onChange={change.setCurrentPassword}
                  onForgotten={() => void change.sendCode()}
                  value={change.currentPassword}
                />
              ) : (
                <>
                  <p className="type-body text-muted">
                    کد به شماره شما (<Ltr>{formatMobile(currentPhone)}</Ltr>) پیامک شد.
                  </p>
                  <AuthCodeField
                    code={change.code}
                    countdown={identitySecondsLeft}
                    error={errors.proof ?? null}
                    id="password-identity-code"
                    isLabelVisible
                    isPending={isPending}
                    onChange={change.setCode}
                    onResend={() => void change.sendCode()}
                  />
                </>
              )}
              <AuthField
                description={change.newPasswordRule}
                error={errors.newPassword}
                inputProps={{
                  autoComplete: "new-password",
                  onChange: (event) =>
                    change.setNewPassword(event.target.value),
                  type: "password",
                  value: change.newPassword,
                }}
                isDisabled={isPending}
                isRequired
                label="رمز تازه"
                prefixIcon={<Lock className="size-5" />}
                size="lg"
              />
            </>
          )}
        </div>
        {/* Outside of the step, so its live region stays in the page while the steps change. */}
        <ChangeActions
          error={errors.form}
          isPending={isPending}
          onCancel={onCancel}
          pendingLabel={
            step === "request" ? "در حال ارسال کد…" : "در حال ذخیره…"
          }
        >
          {step === "request" ? "ارسال کد" : "ذخیره رمز تازه"}
        </ChangeActions>
      </div>
    </Form>
  );
}
