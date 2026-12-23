import type { GlobalConfig } from "payload";

import { commercePolicyEntity } from "@repo/schema/settings/commerce-policy";

import { globalTags, revalidator } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CommercePolicyGlobal: GlobalConfig = {
  slug: "commerce-policy",
  label: "سیاست‌های فروشگاه",
  access: { read: staffOnly, update: adminOnly },
  admin: { hidden: hiddenUnlessAdmin },
  fields: payloadFields(commercePolicyEntity).all(),
  hooks: revalidator.globalHooks("commerce-policy", {
    tags: () => globalTags("commerce-policy",),
  },),
};
