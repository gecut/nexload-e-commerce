import { match } from "ts-pattern";

import type { SmsTemplateSendResult } from "./send.service";

export type SmsDeliveryOutcome =
  | { lastError: string; next: "failed" | "uncertain"; providerStatus: string | null }
  | { lastError: string; next: "retry" }
  | { next: "sent"; providerReference: string };

/**
 * Maps one send result to the next state of its delivery: refused and skipped are final failures,
 * unreachable goes through the retry policy, uncertain is final and never sent again.
 */
export function deliveryOutcome(result: SmsTemplateSendResult): SmsDeliveryOutcome {
  return match(result)
    .with({ kind: "sent", }, ({ messageId, }) => ({ next: "sent" as const, providerReference: messageId, }))
    .with({ kind: "refused", }, ({ code, }) => ({
      lastError: `SMS_PROVIDER_REFUSED_${code}`,
      next: "failed" as const,
      providerStatus: String(code),
    }))
    .with({ kind: "unreachable", }, () => ({
      lastError: "SMS_PROVIDER_UNREACHABLE",
      next: "retry" as const,
    }))
    .with({ kind: "uncertain", }, () => ({
      lastError: "SMS_DELIVERY_UNCERTAIN",
      next: "uncertain" as const,
      providerStatus: null,
    }))
    .with({ kind: "skipped", }, ({ reason, }) => ({
      lastError: `SMS_SKIPPED_${reason.toUpperCase().replaceAll("-", "_")}`,
      next: "failed" as const,
      providerStatus: null,
    }))
    .exhaustive();
}
