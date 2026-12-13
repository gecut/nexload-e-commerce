import { InputOTP } from "@heroui/react";

import { OTP_LENGTH } from "./_otp-length.constants";

/**
 * One slot per code digit, for an `InputOTP` with `maxLength={OTP_LENGTH}`. The slots fill the
 * column at the tall control height (control-lg), the height of the phone field before them, and the
 * digits take the section-title size: the code is the whole task of its step.
 */
export function OtpSlots() {
  return (
    <InputOTP.Group className="w-full gap-2 sm:gap-3">
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <InputOTP.Slot
          className="type-section-title rounded-soft h-control-lg font-semibold tabular-nums"
          index={index}
          key={index}
        />
      ))}
    </InputOTP.Group>
  );
}
