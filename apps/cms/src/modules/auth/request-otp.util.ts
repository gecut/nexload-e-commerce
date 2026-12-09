import type { PayloadRequest } from "payload";

import { match } from "ts-pattern";

import type { SmsTemplateSendResult } from "@/modules/sms";

export type OtpDelivery = "failed" | "sent" | "skipped";

/** The one login code of test OTP mode (`CMS_TEST_OTP_ENABLED=true`), which sends no SMS. */
export const TEST_LOGIN_CODE = "111111";

/** A random six-digit login code, or the fixed test code while test OTP mode is on. */
export function loginCode(testOtpEnabled: boolean, random: () => number): string {
  if (testOtpEnabled) return TEST_LOGIN_CODE;

  return String(random()).padStart(6, "0");
}

/** A skipped login code is acceptable only outside production; every other non-sent result fails. */
export function otpDeliveryOutcome(result: SmsTemplateSendResult, nodeEnv: string): OtpDelivery {
  return match(result)
    .with({ kind: "sent", }, () => "sent" as const)
    .with({ kind: "skipped", }, () => (nodeEnv === "production" ? "failed" as const : "skipped" as const))
    .with({ kind: "refused", }, { kind: "unreachable", }, { kind: "uncertain", }, () => "failed" as const)
    .exhaustive();
}

/**
 * The login code is sent inline, right after its challenge is created, because the handler must answer
 * with the delivery result; `runAfterCommit` would run the send after the answer. That is safe only while
 * no transaction wraps the handler: the create then commits on its own before the send.
 */
export function assertOutsideTransaction(req: Pick<PayloadRequest, "transactionID">): void {
  if (req.transactionID) throw new Error("LOGIN_CODE_SEND_INSIDE_TRANSACTION");
}
