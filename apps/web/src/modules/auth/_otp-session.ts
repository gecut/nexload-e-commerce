export type OtpSession = {
  challengeToken: string
  phone: string
};

export const otpSessionStorageKey = "kolahatbox:otp-login";

export function parseOtpSession(value: string | null): OtpSession | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === "object"
      && parsed !== null
      && "challengeToken" in parsed
      && typeof parsed.challengeToken === "string"
      && "phone" in parsed
      && typeof parsed.phone === "string"
    ) {
      return {
        challengeToken: parsed.challengeToken,
        phone: parsed.phone,
      };
    }
  } catch {
    return null;
  }

  return null;
}
