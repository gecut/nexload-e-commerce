import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { fetchCredit } from "./kavenegar.adapter";
import { sendTemplateSms } from "./send.service";
import { readSmsSettings } from "./settings.service";

type SmsHandlers = CMSOperationHandlers<typeof cmsOperations>["sms"];

export const smsHandlers: SmsHandlers = {
  async getCredit({ req, }) {
    const settings = await readSmsSettings(req);

    return { credit: settings.apiKey === null ? null : await fetchCredit(settings.apiKey), };
  },
  async sendTest({ input, req, }) {
    // The admin-sms-failing template with a zero count: it carries no customer or order data.
    const result = await sendTemplateSms(req, {
      data: { failedCount: 0, key: "admin-sms-failing", },
      recipient: input.phone,
    });

    return { result: result.kind, };
  },
};
