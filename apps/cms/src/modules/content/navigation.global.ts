import type { GlobalConfig } from "payload";

import { navigationEntity } from "@repo/schema/content/navigation";

import { navigationTags, revalidator } from "@/modules/integration";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Navigation: GlobalConfig = {
  slug: "navigation",
  label: "منوی سایت",
  access: { read: publicRead, update: staffOnly },
  admin: { description: "لینک‌هایی که مشتری در منوی بالای سایت می‌بیند." },
  fields: payloadFields(navigationEntity).all(),
  hooks: revalidator.globalHooks("navigation", {
    tags: navigationTags,
  },),
};
