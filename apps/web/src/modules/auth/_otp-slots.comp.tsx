import { InputOTP } from "@heroui/react";

import { OTP_LENGTH } from "./_otp-length.constants";

/** One slot per code digit, for an `InputOTP` with `maxLength={OTP_LENGTH}`. */
export function OtpSlots() {
  return (
    <InputOTP.Group>
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <InputOTP.Slot index={index} key={index} />
      ))}
    </InputOTP.Group>
  );
}
