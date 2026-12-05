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
