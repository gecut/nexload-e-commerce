"use client";

import { StatusRegion, useReturnedFocus } from "@/shared/ui";

import type { OtpSignIn } from "./_otp-sign-in.feature.client";

import { AuthCodeField } from "./code-field.comp.client";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

export type OtpFormProps = {
  /** The OTP state from `useOtpSignIn`; the card owns it and renders the step title. */
  otp: OtpSignIn;
};

/** The two OTP steps: the phone number, then the code, which verifies itself once complete. */
export function OtpForm({ otp }: OtpFormProps) {
  const {
    changeCode,
    code,
    isPending,
    notice,
    phone,
    requestCode,
    resendCode,
    secondsLeft,
    setPhone,
    step,
    verify,
  } = otp;

  const phoneForm = useReturnedFocus<HTMLFormElement>(isPending);

  return step === "phone" ? (
    <form
      className="grid gap-5"
      ref={phoneForm}
      onSubmit={(event) => {
        event.preventDefault();
        void requestCode();
      }}
    >
      {/* The field and its error share one block: an empty live region adds no gap. */}
      <div className="grid">
        <PhoneField
          disabled={isPending}
          label="شماره موبایل"
          onChange={setPhone}
          value={phone}
        />
        <StatusRegion
          className={notice ? "mt-3" : undefined}
          message={notice}
        />
      </div>

      <AuthSubmitButton
        isPending={isPending}
        pendingLabel="در حال ارسال کد…"
        size="lg"
      >
        دریافت کد تأیید
      </AuthSubmitButton>
    </form>
  ) : (
    <div className="grid gap-5">
      <AuthCodeField
        code={code}
        countdown={secondsLeft}
        error={notice?.text ?? null}
        id="otp-input"
        isPending={isPending}
        onChange={changeCode}
        onResend={() => void resendCode()}
      />

      <AuthSubmitButton
        isPending={isPending}
        onPress={() => void verify()}
        pendingLabel="در حال بررسی کد…"
        size="lg"
      >
        تأیید و ادامه
      </AuthSubmitButton>
    </div>
  );
}
