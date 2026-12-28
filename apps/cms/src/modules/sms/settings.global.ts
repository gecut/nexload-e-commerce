import type { Field, GlobalConfig } from "payload";

import { smsSettingsEntity } from "@repo/schema/settings/sms-settings";

import { revalidator, smsSettingsTags } from "@/modules/integration";
import { adminOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

// Admin tools: a test send and the remaining provider credit. `ui` fields store nothing.
const uiFields: Field[] = [
  {
    name: "smsTestSend",
    type: "ui",
    label: "ارسال پیامک آزمایشی",
    admin: { components: { Field: "@/admin/sms-settings/test-send.comp#SmsTestSend", }, },
  },
  {
    name: "smsCredit",
    type: "ui",
    label: "اعتبار پیامک",
    admin: { components: { Field: "@/admin/sms-settings/credit.comp#SmsCredit", }, },
  },
];

export const SmsSettingsGlobal: GlobalConfig = {
  slug: "sms-settings",
  label: "تنظیمات پیامک",
  access: { read: adminOnly, update: adminOnly },
  admin: { description: "تعیین کنید کدام پیامک‌ها فرستاده شود و هشدارها به کدام مدیران برسد." },
  fields: [...payloadFields(smsSettingsEntity).all(), ...uiFields],
  hooks: revalidator.globalHooks("sms-settings", { tags: smsSettingsTags, }),
};
