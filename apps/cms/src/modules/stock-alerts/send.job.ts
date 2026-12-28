import type { PayloadRequest, TaskConfig } from "payload";

import { readSmsSettings, resolveSmsSend } from "@/modules/sms";
import { logCmsJobItemError, withCmsJob } from "@/shared/lib";

import { withAlertRunLock } from "./_run-lock.service";
import { findDueAlerts, postponeAlert, sendAlert } from "./_send-alert.service";

const RUN_LIMIT = 50;

type StockAlertsRun = { failed: number; scanned: number; sent: number };

type StockAlertsTaskContract = {
  input: Record<string, never>
  output: StockAlertsRun
};

const NOTHING_DONE: StockAlertsRun = { failed: 0, scanned: 0, sent: 0 };

async function sendDueAlerts(req: PayloadRequest, now: Date): Promise<StockAlertsRun> {
  const settings = await readSmsSettings(req);

  // While the shop does not send this SMS everybody keeps waiting.
  if (!resolveSmsSend(settings, "back-in-stock").send) return NOTHING_DONE;
  const alerts = await findDueAlerts(req, now, RUN_LIMIT);
  const sentOf = new Map<number, number>();
  let failed = 0;

  for (const alert of alerts) {
    const alreadySent = sentOf.get(alert.variantId) ?? 0;

    try {
      if (await sendAlert(req, alert, { alreadySent, now, settings }) === "sent") {
        sentOf.set(alert.variantId, alreadySent + 1);
      }
    } catch (error) {
      failed += 1;
      logCmsJobItemError("sendStockAlerts", alert.id, error, "CMS stock alert item failed");
      // Otherwise the oldest row of a variant would fail every minute and keep the others from their turn.
      await postponeAlert(req, alert.id, now);
    }
  }
  const sent = [...sentOf.values()].reduce((total, count) => total + count, 0);

  return { failed, scanned: alerts.length, sent };
}

/**
 * One run. It looks at the state, not at events, so every way in which stock comes back is covered. A run that meets
 * another one does nothing.
 */
export async function sendWaitingAlerts(req: PayloadRequest, now = new Date()): Promise<StockAlertsRun> {
  return await withAlertRunLock(req, () => sendDueAlerts(req, now)) ?? NOTHING_DONE;
}

/** Tells waiting customers that a variant can be bought again. */
export const stockAlertsJob: TaskConfig<StockAlertsTaskContract> = {
  slug: "sendStockAlerts",
  schedule: [{ cron: "* * * * *", queue: "commerce-notifications", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "sendStockAlerts",
    async () => ({ output: await sendWaitingAlerts(req), }),
  ),
  inputSchema: [],
  outputSchema: [
    { name: "failed", type: "number", required: true, },
    { name: "scanned", type: "number", required: true, },
    { name: "sent", type: "number", required: true, }
  ],
};
