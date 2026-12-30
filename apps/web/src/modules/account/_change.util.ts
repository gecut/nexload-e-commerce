import { ORPCError } from "@orpc/client";
import { match } from "ts-pattern";

import { passwordLength, tooManyCodeTries } from "@/modules/auth/features";
import { formatNumber } from "@/shared/lib";
import { readableApiError } from "@/shared/lib/client";
import {
  MOBILE_ERROR_MESSAGES_FA,
  normalizeIranMobile,
  validateIranMobile,
} from "@nexload-sdk/persian/mobile";

/** How the customer shows that the open session is theirs. */
export type ProofKind = "code" | "password";

/** The field a message stands at; `form` is for a message about none of them. */
export type ChangePlace = "code" | "form" | "newPassword" | "phone" | "proof";

export type ChangeErrors = Partial<Record<ChangePlace, string>>;

const WRONG_PASSWORD = "رمز فعلی درست نیست.";

/** What a new password must be, to read before it is typed. */
export const newPasswordRule = `دست‌کم ${formatNumber(passwordLength.min)} نویسه.`;

/** Why the number cannot be the new one. The API answers the current number with a general message, so it is caught here. */
export function newPhoneError(
  value: string,
  currentPhone: string,
): string | null {
  const mobile = validateIranMobile(value);

  if (!mobile.ok) return MOBILE_ERROR_MESSAGES_FA[mobile.reason];
  if (normalizeIranMobile(value) === normalizeIranMobile(currentPhone)) {
    return "این همان شماره فعلی شماست. شماره تازه را وارد کنید.";
  }

  return null;
}

export function newPasswordError(value: string): string | null {
  if (value.length < passwordLength.min)
    return `رمز تازه باید دست‌کم ${formatNumber(passwordLength.min)} نویسه باشد.`;
  if (value.length > passwordLength.max)
    return `رمز تازه حداکثر ${formatNumber(passwordLength.max)} نویسه است.`;

  return null;
}

/** Why the current password proves nothing. No account has a password outside of the limits, so such a one is not sent. */
export function currentPasswordError(value: string): string | null {
  if (value === "") return "رمز فعلی را وارد کنید.";

  return value.length < passwordLength.min || value.length > passwordLength.max ? WRONG_PASSWORD : null;
}

export type RefusedChange = {
  /** The code to the current number was used up, so another try needs a new one. */
  isProofSpent: boolean;
  place: ChangePlace;
  text: string;
};

/** What a refused change, or a refused request for the code to the new number, tells the customer, where it stands, and whether their proof is still good. */
export function refusedChange(
  error: unknown,
  proofKind: ProofKind,
): RefusedChange {
  const text = readableApiError(error);

  return (
    match(error instanceof ORPCError ? error.code : null)
      .with("WRONG_PROOF", () => ({
        isProofSpent: false,
        place: "proof" as const,
        text:
          proofKind === "password"
            ? WRONG_PASSWORD
            : "کد درست نیست یا زمان آن تمام شده است.",
      }))
      .with("WRONG_CODE", () => ({
        isProofSpent: false,
        place: "code" as const,
        text,
      }))
      .with("PHONE_IN_USE", () => ({
        isProofSpent: false,
        place: "phone" as const,
        text,
      }))
      // Too many tries. With a code, that code is good no more, and the general text does not say so.
      .with("RATE_LIMITED", () => ({
        isProofSpent: false,
        place: "form" as const,
        text: proofKind === "code" ? tooManyCodeTries : text,
      }))
      .with("SMS_DELIVERY_FAILED", () => ({
        isProofSpent: proofKind === "code",
        place: "form" as const,
        text:
          proofKind === "code"
            ? "پیامک به شماره تازه فرستاده نشد. برای تلاش دوباره، یک کد تازه به شماره فعلی می‌فرستیم."
            : text,
      }))
      // Open: any other API code (an ended session), and an error without a response.
      .otherwise(() => ({ isProofSpent: false, place: "form" as const, text }))
  );
}

/** Why the code to the current number was not sent. */
export function identityCodeError(error: unknown): string {
  if (error instanceof ORPCError && error.code === "RATE_LIMITED") {
    return "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.";
  }

  return readableApiError(error);
}
