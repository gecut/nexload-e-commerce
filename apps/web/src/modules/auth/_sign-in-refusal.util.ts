import { ORPCError } from "@orpc/client";

import { readableApiError } from "@/shared/lib/client";

/**
 * Why a sign-in was refused. The API answers a wrong password or code with `UNAUTHORIZED`, whose general
 * text asks the visitor to sign in first. The password text names both fields, so it does not tell whether
 * the number has an account.
 */
export function signInRefusal(
  error: unknown,
  proof: "code" | "password",
): string {
  if (error instanceof ORPCError && error.code === "UNAUTHORIZED") {
    return proof === "password"
      ? "شماره موبایل یا رمز عبور درست نیست."
      : "کد درست نیست یا زمان آن تمام شده است.";
  }

  return readableApiError(error);
}
