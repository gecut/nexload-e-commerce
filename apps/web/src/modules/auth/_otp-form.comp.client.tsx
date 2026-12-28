"use client";

import { StatusRegion } from "@/shared/ui";

import type { OtpSignIn } from "./_otp-sign-in.hook.client";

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
    code,
    countdown,
    handleCodeChange,
    handleRequestOtp,
    handleResendOtp,
    handleVerifyOtp,
    isOtpPending,
    otpMessage,
    otpStep,
    phone,
    setPhone,
  } = otp;
  const message = otpMessage
    ? { text: otpMessage, tone: "danger" as const }
    : null;

  return otpStep === "phone" ? (
    <form className="grid gap-5" onSubmit={(e) => void handleRequestOtp(e)}>
      {/* The field and its error share one block: an empty live region adds no gap. */}
      <div className="grid">
        <PhoneField
          disabled={isOtpPending}
          label="شماره موبایل"
          onChange={setPhone}
          value={phone}
        />
        <StatusRegion
          className={message ? "mt-3" : undefined}
          message={message}
        />
      </div>

      <AuthSubmitButton
        isPending={isOtpPending}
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
        countdown={countdown}
        error={otpMessage}
        id="otp-input"
        isPending={isOtpPending}
        onChange={handleCodeChange}
        onResend={() => void handleResendOtp()}
      />

      <AuthSubmitButton
        isPending={isOtpPending}
        onPress={() => void handleVerifyOtp(code)}
        pendingLabel="در حال بررسی کد…"
        size="lg"
      >
        تأیید و ادامه
      </AuthSubmitButton>
    </div>
  );
}
