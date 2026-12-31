import type { TaskConfig } from "payload";

import { withCmsJob } from "@/shared/lib";
import { purgeSmsMessages } from "@nexload-sdk/sms/payload";

type SmsPurgeTaskContract = {
  input: Record<string, never>
  output: { deleted: number }
};

/**
 * Deletes the messages past the retention of `createShopSmsPlugin`, once a night. A night with more of them than one
 * call deletes leaves the rest for the next.
 */
export const smsPurgeJob: TaskConfig<SmsPurgeTaskContract> = {
  slug: "smsPurge",
  schedule: [{ cron: "30 0 * * *", queue: "commerce-notifications-sms", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "smsPurge",
    async () => ({ output: { deleted: (await purgeSmsMessages(req)).deleted, }, }),
  ),
  inputSchema: [],
  outputSchema: [{ name: "deleted", type: "number", required: true, }],
};
