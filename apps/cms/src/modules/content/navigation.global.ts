import type { GlobalConfig } from "payload";

import { navigationEntity } from "@repo/schema/content/navigation";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publicRead, staffOnly } from "../access";

export const Navigation: GlobalConfig = {
  slug: "navigation",
  label: "منو",
  access: { read: publicRead, update: staffOnly },
  admin: { group: "محتوا", },
  fields: payloadFields(navigationEntity).all(),
};
