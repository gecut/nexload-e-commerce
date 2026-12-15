import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import { currentCmsLogger } from "@/shared/lib";
import { maskReceptor } from "@nexload-sdk/sms";
import { enqueueSms } from "@nexload-sdk/sms/payload";

import { claimDispatchKey } from "./dispatch-key.service";
import { resolveSmsSend, type SmsRuntimeSettings } from "./settings.service";
import { buildSmsTokens } from "./tokens.util";

export const SMS_FAILING_THRESHOLD = 5;
export const SMS_FAILING_WINDOW_MS = 15 * 60_000;

/**
 * Queues one `admin-sms-failing` message per admin phone when recent `sms-messages` keep failing.
 * The dispatch key holds the 15-minute bucket, so one alert goes out per window and phone. The alert's own
 * failures are not counted, so a failing alert cannot raise another one. Admin phones are exempt from the daily limit.
 */
export async function raiseSmsFailingAlert(
  req: PayloadRequest,
  settings: SmsRuntimeSettings,
  now = new Date(),
): Promise<number> {
  // Same gate as the projector: no row is queued for a message that would not be sent.
  if (!resolveSmsSend(settings, "admin-sms-failing").send) return 0;
  const started = await initTransaction(req);

  try {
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
    const failedCount = failing.totalDocs;

    if (failedCount < SMS_FAILING_THRESHOLD) {
      if (started) await commitTransaction(req);

      return 0;
    }
    const bucket = Math.floor(now.getTime() / SMS_FAILING_WINDOW_MS);
    let queued = 0;

    for (const phone of settings.adminPhones) {
      if (!await claimDispatchKey(req, `sms-failing:${bucket}:${phone}`)) continue;
      const result = await enqueueSms(req, {
        template: "admin-sms-failing",
        to: phone,
        tokens: buildSmsTokens({ failedCount, key: "admin-sms-failing", }),
      });

      if (result.queued) {
        queued += 1;
      } else {
        currentCmsLogger("sms-health").warn(
          { event: "sms.failing_alert.invalid_receptor", outcome: "failure", receptor: maskReceptor(phone), },
          "SMS failing alert not queued: the admin phone is not a valid mobile number",
        );
      }
    }
    if (started) await commitTransaction(req);
    if (queued > 0) {
      currentCmsLogger("sms-health").warn(
        { event: "sms.failing_alert.queued", failedCount, outcome: "failure", queued, },
        "SMS failing alert queued",
      );
    }

    return queued;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}
