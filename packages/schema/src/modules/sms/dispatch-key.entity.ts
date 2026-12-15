import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";

export const smsDispatchKeyEntity = defineEntity({
  name: "SmsDispatchKey",
  fields: {
    key: ltrTextField({ index: true, label: "کلید ارسال", required: true, unique: true, }),
    message: field.relationship({
      nullable: true,
      payload: { index: true, label: "پیامک", },
      relationTo: "sms-messages",
    }),
  },
});
