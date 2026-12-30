import { ORPCError } from "@orpc/client";

import { readableApiError } from "@/shared/lib/client";

/** The password or the code is wrong; every other refusal is about something else. */
export function isWrongProof(error: unknown): boolean {
  return error instanceof ORPCError && error.code === "UNAUTHORIZED";
}

/**
 * Why a sign-in was refused. The API answers a wrong password or code with `UNAUTHORIZED`, whose general
 * text asks the visitor to sign in first. The password text names both fields, so it does not tell whether
 * the number has an account.
 */
export function signInRefusal(
  error: unknown,
  proof: "code" | "password",
): string {
  if (isWrongProof(error)) {
    return proof === "password"
      ? "شماره موبایل یا رمز عبور درست نیست."
      : "کد درست نیست یا زمان آن تمام شده است.";
  }

  return readableApiError(error);
}

/** Why a code was not sent. The general text of too many requests does not say what to do. */
export function codeRequestRefusal(error: unknown): string {
  if (error instanceof ORPCError && error.code === "RATE_LIMITED") {
    return "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.";
  }

  return readableApiError(error);
}
