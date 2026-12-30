"use client";

import { InputOTP, Label } from "@heroui/react";
import { useId } from "react";

import { formatNumber } from "@/shared/lib";
import { StatusRegion, TextButton, useReturnedFocus } from "@/shared/ui";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { OtpSlots } from "./_otp-slots.comp";
import { sanitizeOtpCode } from "./otp-code.util";
import { OTP_LENGTH } from "./otp-length.constants";

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return toPersianDigits(
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
  );
}

export type AuthCodeFieldProps = {
  code: string;
  /** Seconds until another code may be asked for; 0 shows the resend button. */
  countdown: number;
  /** Why the code was refused, announced below the field. */
  error: string | null;
  id: string;
  isPending: boolean;
  /** Shows the label, for a code that stands beside other fields. A code alone in its step has a heading instead. */
  isLabelVisible?: boolean;
  /** Receives Latin digits only, whatever the keyboard types. */
  onChange: (code: string) => void;
  onResend: () => void;
};

/** The entry of a code from an SMS, with its error and the timer of the next one. It takes focus when it appears. */
export function AuthCodeField({
  code,
  countdown,
  error,
  id,
  isLabelVisible = false,
  isPending,
  onChange,
  onResend,
}: AuthCodeFieldProps) {
  const errorId = useId();
  // A check locks the field, and a sent code takes the button away.
  const place = useReturnedFocus<HTMLDivElement>(isPending);

  return (
    <div className="grid gap-3" ref={place}>
      <Label className={isLabelVisible ? undefined : "sr-only"} htmlFor={id}>
        کد {formatNumber(OTP_LENGTH)} رقمی پیامک‌شده
      </Label>
      {/* The slots read left to right, as the digits arrive in the SMS. */}
      <div className="flex justify-center" dir="ltr">
        <InputOTP
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          autoFocus
          id={id}
          inputMode="numeric"
          isDisabled={isPending}
          maxLength={OTP_LENGTH}
          onChange={(next) => onChange(sanitizeOtpCode(next))}
          value={code}
          variant="secondary"
        >
          <OtpSlots />
        </InputOTP>
      </div>
      <div className="grid">
        {/* The seconds are not read out one by one; the resend offer is, once it stands there. */}
        <p
          aria-live={countdown > 0 ? "off" : "polite"}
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
                isPending={isPending}
                onPress={onResend}
                type="button"
              >
                ارسال دوباره
              </TextButton>
            </>
          )}
        </p>
        <div id={errorId}>
          <StatusRegion
            className={error ? "mt-2" : undefined}
            message={error ? { text: error, tone: "danger" } : null}
          />
        </div>
      </div>
    </div>
  );
}
