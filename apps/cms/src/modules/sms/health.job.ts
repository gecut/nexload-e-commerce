import type { PayloadRequest, TaskConfig } from "payload";

import { withCmsJob, writeCmsTrace } from "@/shared/lib";

import { raiseSmsFailingAlert } from "./_failing-alert.service";
import { readSmsQueueBacklog } from "./_queue-backlog.service";
import { readSmsSettings } from "./settings.service";

type SmsHealthTaskContract = {
  input: Record<string, never>
  output: { alerts: number }
};

/** One health pass: the failing alert on `sms-messages`, then the backlog snapshot. Returns the alerts queued. */
export async function runSmsHealth(req: PayloadRequest, now = new Date()): Promise<number> {
  const settings = await readSmsSettings(req);
  const alerts = await raiseSmsFailingAlert(req, settings, now);

  writeCmsTrace(
    {
      ...await readSmsQueueBacklog(req),
      component: "queue",
      durationMs: 0,
      event: "cms.queue.backlog",
    },
    "Commerce queue backlog snapshot",
  );

  return alerts;
}

export const smsHealthJob: TaskConfig<SmsHealthTaskContract> = {
  slug: "smsHealth",
  schedule: [{ cron: "* * * * *", queue: "commerce-notifications-sms", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "smsHealth",
    async () => ({ output: { alerts: await runSmsHealth(req), }, }),
  ),
  inputSchema: [],
  outputSchema: [{ name: "alerts", type: "number", required: true, }],
};
