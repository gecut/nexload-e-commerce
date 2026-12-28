import type { PayloadRequest } from "payload";

import { readSmsSettings, resolveSmsSend } from "@/modules/sms";

/** Whether the shop sends the back-in-stock SMS now. The storefront offers the alert only while it does. */
export async function stockAlertsOffered(req: PayloadRequest): Promise<boolean> {
  return resolveSmsSend(await readSmsSettings(req), "back-in-stock").send;
}
