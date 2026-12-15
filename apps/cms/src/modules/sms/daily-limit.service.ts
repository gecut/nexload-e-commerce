import type { PayloadRequest } from "payload";

import type { SmsRuntimeSettings } from "./settings.service";

import { countSmsToPhoneSince } from "./phone-count.service";

const DAY_MS = 24 * 60 * 60_000;

/**
 * Whether one more SMS to the phone stays under the daily limit: the SMS of the last 24 hours, compared with
 * `dailyLimitPerPhone`. `exemptAdminPhones` lets notifications to an admin phone through without a count
 * (the event projection); a login code counts for every phone, admins included.
 */
export async function isUnderSmsDailyLimit(
  req: PayloadRequest,
  settings: Pick<SmsRuntimeSettings, "adminPhones" | "dailyLimitPerPhone">,
  phone: string,
  options: { exemptAdminPhones: boolean; now?: Date; overrideAccess?: boolean },
): Promise<boolean> {
  if (options.exemptAdminPhones && settings.adminPhones.includes(phone)) return true;
  const now = options.now ?? new Date();
  const sentToday = await countSmsToPhoneSince(
    req,
    phone,
    new Date(now.getTime() - DAY_MS),
    { overrideAccess: options.overrideAccess ?? false, },
  );

  return sentToday < settings.dailyLimitPerPhone;
}
