import type { SmsAdapter } from "@nexload-sdk/sms";

import { kavenegarAdapter, mockSmsAdapter } from "@nexload-sdk/sms/server/adapters";

/** The providers the SMS server sends through. The mock provider sends nothing yet reports `sent`, so production has none. */
export function shopSmsAdapters (nodeEnv: string): SmsAdapter[] {
  return nodeEnv === "production" ? [kavenegarAdapter] : [kavenegarAdapter, mockSmsAdapter()];
}
