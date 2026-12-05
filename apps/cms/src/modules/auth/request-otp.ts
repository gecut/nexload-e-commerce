import type { PayloadRequest } from "payload";

import { match } from "ts-pattern";

import type { SmsTemplateSendResult } from "../sms/send-sms";

export type OtpDelivery = "failed" | "sent" | "skipped";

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
