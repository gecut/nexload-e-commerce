import type { Field, GlobalConfig } from "payload";

import { smsSettingsEntity } from "@repo/schema/settings/sms-settings";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly } from "../../shared/lib/principal.access";
import { apiKeyAfterRead, apiKeyBeforeChange } from "./sms-settings";

// The provider key is write-only: it is stored sealed and read back as a mask.
function withApiKeyHooks(field: Field): Field {
  if (field.type !== "text" || field.name !== "apiKey") return field;

  return {
    ...field,
    hooks: {
      ...field.hooks,
      afterRead: [...(field.hooks?.afterRead ?? []), apiKeyAfterRead],
      beforeChange: [...(field.hooks?.beforeChange ?? []), apiKeyBeforeChange],
    },
  };
}

// Admin tools: a test send and the remaining provider credit. `ui` fields store nothing.
const uiFields: Field[] = [
  {
    name: "smsTestSend",
    type: "ui",
    admin: { components: { Field: "@/components/payload/sms-settings/sms-test-send#SmsTestSend", }, },
  },
  {
    name: "smsCredit",
    type: "ui",
    admin: { components: { Field: "@/components/payload/sms-settings/sms-credit#SmsCredit", }, },
  },
];

// No revalidation hooks: SMS settings are not storefront data.
export const SmsSettingsGlobal: GlobalConfig = {
  slug: "sms-settings",
  label: "تنظیمات پیامک",
  access: { read: adminOnly, update: adminOnly },
  admin: { group: "مدیریت", },
  fields: [...payloadFields(smsSettingsEntity).all().map(withApiKeyHooks), ...uiFields],
};
