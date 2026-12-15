import { match, P } from "ts-pattern";

import { smsServer } from "@/modules/sms";
import { apiEnv, cms, logApiError } from "@/shared/lib";
import { currentLogger } from "@/shared/lib/logging.service";
import { isSmsError, type SmsError } from "@nexload-sdk/sms";

export type LoginCodeDelivery = "failed" | "sent" | "skipped";

/**
 * Whether a refused send still lets the login go on: only a missing provider outside production does. Every other
 * code is a real failure. `.exhaustive()` makes a new `SmsError` code a compile error here.
 */
function deliveryAfterError(code: SmsError["code"]): Exclude<LoginCodeDelivery, "sent"> {
  return match(code)
    .with("NO_ACTIVE_PROVIDER", () => (apiEnv.nodeEnv === "production" ? "failed" as const : "skipped" as const))
    .with(
      P.union(
        "CLAIM_LIMIT",
        "EXPIRED",
        "INVALID_CREDENTIALS",
        "INVALID_RECEPTOR",
        "INVALID_TOKENS",
        "INVALID_TRANSITION",
        "MESSAGE_NOT_FOUND",
        "PROVIDER_ACCOUNT",
        "PROVIDER_ERROR",
        "PROVIDER_TIMEOUT",
        "PROVIDER_UNMAPPED",
        "SEAL_INVALID",
        "SEAL_KEY_UNKNOWN",
        "TEMPLATE_NOT_DEPLOYED",
        "TEMPLATE_UNKNOWN",
      ),
      () => "failed" as const,
    )
    .exhaustive();
}

/**
 * Sends one login code now. The code is a token of the `sensitive` `otp` template: the SDK stores it redacted, and
 * nothing here logs it, the receptor or the provider answer.
 */
export async function sendLoginCode(phone: string, code: string): Promise<LoginCodeDelivery> {
  const startedAt = Date.now();

  try {
    await smsServer.sendNow({ template: "otp", to: phone, tokens: { token: code, }, });

    return "sent";
  } catch (error) {
    const delivery = isSmsError(error) ? deliveryAfterError(error.code) : "failed";

    if (delivery === "skipped") {
      currentLogger("auth").warn(
        { event: "auth.login_code.skipped", outcome: "skipped", reason: "NO_ACTIVE_PROVIDER", },
        "Login code not sent: no active SMS provider outside production",
      );
    } else {
      logApiError(
        {
          component: "auth",
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "auth.login_code.send_failed",
          ...(isSmsError(error) ? { smsErrorCode: error.code, } : {}),
        },
        error,
        "Login code send failed",
      );
    }

    return delivery;
  }
}

/**
 * Sends the code a CMS challenge carries (none in test OTP mode). When the send fails the challenge is cancelled, so
 * the 60-second and daily limits do not lock the customer out of a code they never got. A failed cancel is logged:
 * the challenge then expires on its own.
 */
export async function deliverLoginCode(
  phone: string,
  challenge: { challengeToken: string; send: { code: string } | null },
): Promise<LoginCodeDelivery> {
  if (!challenge.send) return "skipped";

  const delivery = await sendLoginCode(phone, challenge.send.code);

  if (delivery === "failed") {
    const startedAt = Date.now();

    try {
      await cms.operations.auth.cancelChallenge({ challengeToken: challenge.challengeToken, });
    } catch (error) {
      logApiError(
        {
          component: "auth",
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "auth.login_code.cancel_failed",
        },
        error,
        "Login challenge cancel failed",
      );
    }
  }

  return delivery;
}
