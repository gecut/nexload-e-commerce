import type { GlobalConfig } from "payload";

import { navigationEntity } from "@repo/schema/content/navigation";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../../shared/lib/principal.access";
import { navigationTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

export const Navigation: GlobalConfig = {
  slug: "navigation",
  label: "منو",
  access: { read: publicRead, update: staffOnly },
  admin: { group: "محتوا", },
  fields: payloadFields(navigationEntity).all(),
  hooks: revalidator.globalHooks("navigation", {
    tags: navigationTags,
  },),
};
