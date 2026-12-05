"use client";

import { Button, InputOTP } from "@heroui/react";
import { Restart as RestartIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Pen2 as PenIcon } from "@solar-icons/react-perf/category/messages/Linear";
import { ClockCircle as ClockIcon } from "@solar-icons/react-perf/category/time/Linear";

import { Ltr } from "@/shared/ui/ltr";
import { StatusMessage } from "@/shared/ui/status-message";

import type { OtpSignIn } from "./_use-otp-sign-in";

import { AuthSubmitButton } from "./_auth-submit-button";
import { PhoneField } from "./_phone-field";

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export type OtpFormProps = {
  /** The OTP state from `useOtpSignIn`; the card owns it. */
  otp: OtpSignIn;
};

export function OtpForm({ otp }: OtpFormProps) {
  const {
    code,
    countdown,
    handleCodeChange,
    handleEditPhone,
    handleRequestOtp,
    handleResendOtp,
    handleVerifyOtp,
    isOtpPending,
    otpMessage,
    otpStep,
    phone,
    setPhone,
  } = otp;

  return otpStep === "phone" ? (
    <form className="space-y-5" onSubmit={(e) => void handleRequestOtp(e)}>
      <PhoneField
        disabled={isOtpPending}
        label="شماره موبایل"
        onChange={setPhone}
        value={phone}
      />
      <AuthSubmitButton
        isDisabled={phone.length < 11}
        isPending={isOtpPending}
        pendingLabel="در حال ارسال کد…"
      >
        دریافت کد تأیید
      </AuthSubmitButton>
      {otpMessage ? (
        <StatusMessage tone="danger">{otpMessage}</StatusMessage>
      ) : null}
      <p className="text-muted type-caption text-center">
        اگر حسابی نداشته باشید، با همین شماره حساب کاربری شما ساخته خواهد شد.
      </p>
    </form>
  ) : (
    <div className="space-y-5">
      <div className="border-border/50 bg-surface-secondary/50 rounded-card type-body flex items-center justify-between gap-3 border p-3">
        <div className="text-muted flex items-center gap-2">
          <PhoneIcon className="text-muted size-4 shrink-0" />
          <span className="type-body">کد ارسال شد به:</span>
          <strong className="text-foreground type-label font-mono tracking-wider tabular-nums">
            <Ltr>{phone}</Ltr>
          </strong>
        </div>
        <Button
          className="text-muted hover:text-foreground type-caption gap-1"
          isDisabled={isOtpPending}
          onPress={handleEditPhone}
          size="sm"
          variant="ghost"
        >
          <PenIcon className="size-3.5" />
          <span>ویرایش</span>
        </Button>
      </div>

      <div className="space-y-2">
        <label
          className="text-foreground type-body block text-center font-semibold"
          htmlFor="otp-input"
        >
          کد ۶ رقمی پیامک‌شده را وارد کنید
        </label>
        <div className="flex justify-center" dir="ltr">
          <InputOTP
            autoFocus
            id="otp-input"
            inputMode="numeric"
            isDisabled={isOtpPending}
            maxLength={6}
            onChange={handleCodeChange}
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

      <div className="bg-surface-secondary/40 rounded-card type-caption flex items-center justify-between px-3 py-2">
        <span className="text-muted">کد را دریافت نکردید؟</span>
        {countdown > 0 ? (
          <div className="text-muted flex items-center gap-1.5">
            <ClockIcon className="text-muted size-3.5" />
            <span>ارسال مجدد تا</span>
            <strong className="text-foreground font-mono font-semibold tabular-nums">
              {formatCountdown(countdown)}
            </strong>
          </div>
        ) : (
          <Button
            className="text-accent type-caption gap-1.5"
            isDisabled={isOtpPending}
            onPress={() => void handleResendOtp()}
            size="sm"
            variant="ghost"
          >
            <RestartIcon className="size-3.5" />
            <span>ارسال مجدد کد</span>
          </Button>
        )}
      </div>

      <AuthSubmitButton
        isDisabled={code.length !== 6}
        isPending={isOtpPending}
        onPress={() => void handleVerifyOtp(code)}
        pendingLabel="در حال بررسی کد…"
      >
        تأیید و ادامه
      </AuthSubmitButton>

      {otpMessage ? (
        <StatusMessage tone="danger">{otpMessage}</StatusMessage>
      ) : null}
    </div>
  );
}
