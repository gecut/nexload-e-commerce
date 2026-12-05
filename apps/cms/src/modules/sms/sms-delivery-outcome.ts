import { match } from "ts-pattern";

import type { SmsSendResult } from "./kavenegar-client";

export type SmsDeliveryOutcome = {
  lastError: string | null;
  next: "failed" | "retry" | "sent" | "uncertain";
  providerStatus: string | null;
};

/**
 * Maps one send result to the next state of its delivery: refused and skipped are final failures,
 * unreachable goes through the retry policy, uncertain is final and never sent again.
 */
export function deliveryOutcome(result: SmsSendResult | { kind: "skipped"; reason: string }): SmsDeliveryOutcome {
  return match(result)
    .with({ kind: "sent", }, () => ({ lastError: null, next: "sent" as const, providerStatus: null, }))
    .with({ kind: "refused", }, ({ code, }) => ({
      lastError: `SMS_PROVIDER_REFUSED_${code}`,
      next: "failed" as const,
      providerStatus: String(code),
    }))
    .with({ kind: "unreachable", }, () => ({
      lastError: "SMS_PROVIDER_UNREACHABLE",
      next: "retry" as const,
      providerStatus: null,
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
