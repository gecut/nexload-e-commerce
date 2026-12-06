import type { PayloadRequest } from "payload";

import { smsTokensSchema } from "@repo/schema/notifications/sms-template";
import { match, P } from "ts-pattern";

import { logCmsJobItemError } from "@/shared/lib";

import type { SmsRuntimeSettings } from "./settings.service";

import { markSmsDeliveryFinal, markSmsDeliverySent, updateDeliveryRetry } from "./_delivery-state.service";
import { isUnderSmsDailyLimit } from "./daily-limit.service";
import { deliveryOutcome } from "./delivery-outcome.util";
import { sendPreparedSms } from "./send.service";

/**
 * Ends a delivery whose provider call already happened as `uncertain`, so no later run sends it again.
 * When even this write fails, the row stays claimed and the stale-claim recovery records it as `uncertain`.
 */
async function endUncertainAfterProviderCall(
  req: PayloadRequest,
  deliveryId: number,
  workerId: string,
): Promise<"failed" | "skipped"> {
  try {
    return await markSmsDeliveryFinal(req, deliveryId, workerId, {
      lastError: "SMS_DELIVERY_UNCERTAIN",
      providerStatus: null,
      status: "uncertain",
    }) ? "failed" : "skipped";
  } catch (error) {
    logCmsJobItemError(
      "deliverNotificationsSms",
      deliveryId,
      error,
      "CMS SMS delivery left claimed for stale-claim recovery",
    );

    return "failed";
  }
}

/** Sends one claimed delivery with its stored template key and tokens, then records the outcome. */
export async function processClaimedSmsDelivery(
  req: PayloadRequest,
  deliveryId: number,
  workerId: string,
  settings: SmsRuntimeSettings,
  fetchImplementation: typeof fetch = fetch,
): Promise<"failed" | "sent" | "skipped"> {
  const delivery = await req.payload.findByID({
    collection: "notification-deliveries",
    depth: 0,
    id: deliveryId,
    overrideAccess: true,
    req,
  });

  if (delivery.status !== "processing" || delivery.claimedBy !== workerId) {
    return "skipped";
  }
  const finalFailure = async (lastError: string) => await markSmsDeliveryFinal(
    req,
    delivery.id,
    workerId,
    { lastError, providerStatus: null, status: "failed", },
  ) ? "failed" : "skipped";
  // Set before the request leaves: once the provider may have answered, the row is never sent again.
  const provider = { called: false, };
  const trackedFetch = ((...args: Parameters<typeof fetch>) => {
    provider.called = true;

    return fetchImplementation(...args);
  }) as typeof fetch;

  try {
    // A row created before the stored template key existed cannot be rebuilt.
    if (delivery.templateKey == null) return await finalFailure("SMS_LEGACY_DELIVERY");
    const tokens = smsTokensSchema.safeParse(delivery.tokens);

    if (!tokens.success) return await finalFailure("SMS_TOKENS_INVALID");
    if (!await isUnderSmsDailyLimit(req, settings, delivery.recipient, {
      exemptAdminPhones: true,
      overrideAccess: true,
    })) {
      return await finalFailure("SMS_DAILY_LIMIT");
    }
    const result = await sendPreparedSms(settings, {
      key: delivery.templateKey,
      recipient: delivery.recipient,
      tokens: tokens.data,
    }, trackedFetch);

    return await match(deliveryOutcome(result))
      .with({ next: "sent", }, async ({ providerReference, }) => await markSmsDeliverySent(
        req,
        delivery.id,
        workerId,
        providerReference,
      ) ? "sent" as const : "skipped" as const)
      .with({ next: P.union("failed", "uncertain"), }, async ({ lastError, next, providerStatus, }) => await markSmsDeliveryFinal(
        req,
        delivery.id,
        workerId,
        { lastError, providerStatus, status: next, },
      ) ? "failed" as const : "skipped" as const)
      .with({ next: "retry", }, async ({ lastError, }) => await updateDeliveryRetry(
        req,
        delivery,
        workerId,
        "attempt-failed",
        lastError,
      ) ? "failed" as const : "skipped" as const)
      .exhaustive();
  } catch (error) {
    logCmsJobItemError(
      "deliverNotificationsSms",
      deliveryId,
      error,
      "CMS SMS delivery item failed",
    );
    if (provider.called) return await endUncertainAfterProviderCall(req, delivery.id, workerId);
    const safeError = error instanceof Error && /^SMS_[A-Z0-9_]+$/u.test(error.message)
      ? error.message.slice(0, 2_000)
      : "SMS_DELIVERY_FAILED";

    return await updateDeliveryRetry(
      req,
      delivery,
      workerId,
      "attempt-failed",
      safeError,
    ) ? "failed" : "skipped";
  }
}
