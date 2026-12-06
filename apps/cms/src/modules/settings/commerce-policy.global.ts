import type { GlobalConfig } from "payload";

import { commercePolicyEntity } from "@repo/schema/settings/commerce-policy";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly, staffOnly } from "../../shared/lib/principal.access";
import { globalTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

export const CommercePolicyGlobal: GlobalConfig = {
  slug: "commerce-policy",
  label: "سیاست‌های فروشگاه",
  access: { read: staffOnly, update: adminOnly },
  admin: { group: "مدیریت", },
  fields: payloadFields(commercePolicyEntity).all(),
  hooks: revalidator.globalHooks("commerce-policy", {
    tags: () => globalTags("commerce-policy",),
  },),
};
