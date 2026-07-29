import { navigationEntity } from "@repo/schema/content/navigation";

import { publicRead, staffOnly } from "../access";

import type { GlobalConfig } from "payload";

export const Navigation: GlobalConfig = {
  slug: "navigation",
  label: "منو",
  access: { read: publicRead, update: staffOnly },
  admin: { group: "محتوا", },
  fields: navigationEntity.payload.all(),
};
