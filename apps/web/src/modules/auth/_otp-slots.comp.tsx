import { InputOTP } from "@heroui/react";

import { OTP_LENGTH } from "./_otp-length.constants";

/**
 * One slot per code digit, for an `InputOTP` with `maxLength={OTP_LENGTH}`. The slots fill the
 * column and the digits take the section-title size: the code is the whole task of its step.
 */
export function OtpSlots() {
  return (
    <InputOTP.Group className="w-full gap-2 sm:gap-3">
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <InputOTP.Slot
          className="type-section-title rounded-soft h-14 font-semibold tabular-nums sm:h-16"
          index={index}
          key={index}
        />
      ))}
    </InputOTP.Group>
  );
}
