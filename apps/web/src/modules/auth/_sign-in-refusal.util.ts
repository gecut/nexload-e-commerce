import { ORPCError } from "@orpc/client";

import { isSignedOutError, readableApiError } from "@/shared/lib/client";

const isRateLimited = (error: unknown) => error instanceof ORPCError && error.code === "RATE_LIMITED";

/** The refusal is about the code: it is wrong or too old, or it was tried too often and is good no more. */
export function isCodeRefusal(error: unknown): boolean {
  return isSignedOutError(error) || isRateLimited(error);
}

/** After five wrong tries the shop takes the code no more, not even the right one. */
export const tooManyCodeTries = "تعداد تلاش‌ها بیش از حد مجاز است. چند دقیقه صبر کنید و با یک کد تازه دوباره تلاش کنید.";

/**
 * Why a sign-in was refused. The API answers a wrong password or code with `UNAUTHORIZED`, whose general
 * text asks the visitor to sign in first. The password text names both fields, so it does not tell whether
 * the number has an account.
 */
export function signInRefusal(
  error: unknown,
  proof: "code" | "password",
): string {
  if (isSignedOutError(error)) {
    return proof === "password"
      ? "شماره موبایل یا رمز عبور درست نیست."
      : "کد درست نیست یا زمان آن تمام شده است.";
  }
  if (proof === "code" && isRateLimited(error)) return tooManyCodeTries;

  return readableApiError(error);
}

/** Why a code was not sent. The general text of too many requests does not say what to do. */
export function codeRequestRefusal(error: unknown): string {
  if (isRateLimited(error)) {
    return "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.";
  }

  return readableApiError(error);
}
