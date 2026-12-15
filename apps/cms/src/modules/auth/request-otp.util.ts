/** The one login code of test OTP mode (`CMS_TEST_OTP_ENABLED=true`), which sends no SMS. */
export const TEST_LOGIN_CODE = "111111";

/** A random six-digit login code, or the fixed test code while test OTP mode is on. */
export function loginCode(testOtpEnabled: boolean, random: () => number): string {
  if (testOtpEnabled) return TEST_LOGIN_CODE;

  return String(random()).padStart(6, "0");
}
