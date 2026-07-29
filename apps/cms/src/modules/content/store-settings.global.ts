import { storeSettingsEntity } from "@repo/schema/content/store-settings";

import { adminOnly, publicRead } from "../access";

import type { GlobalConfig } from "payload";

export const StoreSettings: GlobalConfig = {
  slug: "store-settings",
  label: "تنظیمات فروشگاه",
  access: { read: publicRead, update: adminOnly },
  admin: { group: "مدیریت", },
  fields: storeSettingsEntity.payload.all(),
};
