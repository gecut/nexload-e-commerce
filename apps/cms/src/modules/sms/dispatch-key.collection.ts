import type { CollectionConfig } from "payload";

import { smsDispatchKeyEntity } from "@repo/schema/sms/dispatch-key";

import { nobody } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const SMS_DISPATCH_KEYS_SLUG = "sms-dispatch-keys";

/**
 * One row per event that already queued its SMS. The unique `key` makes a replayed
 * event handler skip the enqueue instead of sending the SMS twice.
 * Only `claimDispatchKey` writes it, on the caller's transaction.
 */
export const SmsDispatchKeys: CollectionConfig = {
  slug: SMS_DISPATCH_KEYS_SLUG,
  labels: { plural: "کلیدهای ارسال پیامک", singular: "کلید ارسال پیامک", },
  access: {
    create: nobody,
    delete: nobody,
    read: nobody,
    update: nobody,
  },
  admin: { hidden: true, },
  fields: payloadFields(smsDispatchKeyEntity).all(),
};
