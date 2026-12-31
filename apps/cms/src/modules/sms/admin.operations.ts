import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { enqueueSms } from "@nexload-sdk/sms/payload";

import { readSmsCredit, recordSmsCredit } from "./credit.service";
import { buildSmsTokens } from "./tokens.util";

type SmsHandlers = CMSOperationHandlers<typeof cmsOperations>["sms"];

export const smsHandlers: SmsHandlers = {
  getCredit: ({ req, }) => readSmsCredit(req),
  async recordCredit({ input, req, }) {
    await recordSmsCredit(req, input);

    return { ok: true, };
  },
  async sendTest({ input, req, }) {
    // The admin-sms-failing template with a zero count: it carries no customer or order data. Each test send is
    // intended, so there is no idempotency key.
    const result = await enqueueSms(req, {
      template: "admin-sms-failing",
      to: input.phone,
      tokens: buildSmsTokens({ failedCount: 0, key: "admin-sms-failing", }),
    });

    return { result: result.queued ? "queued" : "invalid-receptor", };
  },
};
