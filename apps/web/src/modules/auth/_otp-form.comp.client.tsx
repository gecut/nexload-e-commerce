"use client";

import { InputOTP } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { StatusRegion, TextButton } from "@/shared/ui";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import type { OtpSignIn } from "./_otp-sign-in.hook.client";

import { OTP_LENGTH } from "./_otp-length.constants";
import { OtpSlots } from "./_otp-slots.comp";
import { PhoneField } from "./phone-field.comp.client";
import { AuthSubmitButton } from "./submit-button.comp.client";

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return toPersianDigits(
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
  );
}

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
      <div className="grid gap-3">
        <label className="sr-only" htmlFor="otp-input">
          کد {formatNumber(OTP_LENGTH)} رقمی پیامک‌شده
        </label>
        {/* The slots read left to right, as the digits arrive in the SMS. */}
        <div className="flex justify-center" dir="ltr">
          <InputOTP
            autoFocus
            id="otp-input"
            inputMode="numeric"
            isDisabled={isOtpPending}
            maxLength={OTP_LENGTH}
            onChange={handleCodeChange}
            value={code}
            variant="secondary"
          >
            <OtpSlots />
          </InputOTP>
        </div>
        <div className="grid">
          <p
            aria-live="polite"
            className="type-caption text-muted min-h-control-sm flex items-center justify-center gap-1.5"
          >
            {countdown > 0 ? (
              <>
                ارسال دوباره کد تا{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {formatCountdown(countdown)}
                </span>
              </>
            ) : (
              <>
                کد نرسید؟
                <TextButton
                  className="text-accent min-h-control-sm inline-flex cursor-pointer items-center font-semibold"
                  isDisabled={isOtpPending}
                  onPress={() => void handleResendOtp()}
                  type="button"
                >
                  ارسال دوباره
                </TextButton>
              </>
            )}
          </p>
          <StatusRegion
            className={message ? "mt-2" : undefined}
            message={message}
          />
        </div>
      </div>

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
