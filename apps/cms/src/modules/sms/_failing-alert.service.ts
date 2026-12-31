import type { PayloadRequest } from "payload";

import { currentCmsLogger } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";
import { maskReceptor } from "@nexload-sdk/sms";
import { enqueueSms } from "@nexload-sdk/sms/payload";

import { resolveSmsSend, type SmsRuntimeSettings } from "./settings.service";
import { buildSmsTokens } from "./tokens.util";

export const SMS_FAILING_THRESHOLD = 5;
export const SMS_FAILING_WINDOW_MS = 15 * 60_000;

/**
 * Queues one `admin-sms-failing` message per admin phone when recent `sms-messages` keep failing.
 * The idempotency key holds the 15-minute bucket, so one alert goes out per window and phone. The alert's own
 * failures are not counted, so a failing alert cannot raise another one. Admin phones are exempt from the daily limit.
 */
export async function raiseSmsFailingAlert(
  req: PayloadRequest,
  settings: SmsRuntimeSettings,
  now = new Date(),
): Promise<number> {
  // Same gate as the projector: no row is queued for a message that would not be sent.
  if (!resolveSmsSend(settings, "admin-sms-failing").send) return 0;
  const { failedCount, queued } = await withTransaction(req, async () => {
    const since = new Date(now.getTime() - SMS_FAILING_WINDOW_MS).toISOString();
    const failing = await req.payload.count({
      collection: "sms-messages",
      overrideAccess: true,
      req,
      where: {
        and: [
          { status: { equals: "failed", }, },
          { template: { not_equals: "admin-sms-failing", }, },
          { updatedAt: { greater_than: since, }, },
        ],
      },
    });
    const count = failing.totalDocs;
    let alerts = 0;

    if (count < SMS_FAILING_THRESHOLD) return { failedCount: count, queued: alerts };
    const bucket = Math.floor(now.getTime() / SMS_FAILING_WINDOW_MS);

    for (const phone of settings.adminPhones) {
      const result = await enqueueSms(
        req,
        {
          template: "admin-sms-failing",
          to: phone,
          tokens: buildSmsTokens({ failedCount: count, key: "admin-sms-failing", }),
        },
        { idempotencyKey: `sms-failing:${bucket}:${phone}`, },
      );

      if (result.queued) {
        alerts += 1;
      } else if (result.reason === "invalid-receptor") {
        currentCmsLogger("sms-health").warn(
          { event: "sms.failing_alert.invalid_receptor", outcome: "failure", receptor: maskReceptor(phone), },
          "SMS failing alert not queued: the admin phone is not a valid mobile number",
        );
      }
    }

    return { failedCount: count, queued: alerts };
  });

  if (queued > 0) {
    currentCmsLogger("sms-health").warn(
      { event: "sms.failing_alert.queued", failedCount, outcome: "failure", queued, },
      "SMS failing alert queued",
    );
  }

  return queued;
}
