import type { GlobalConfig } from "payload";

import { storeSettingsEntity } from "@repo/schema/content/store-settings";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly, publicRead } from "../access";

export const StoreSettings: GlobalConfig = {
  slug: "store-settings",
  label: "تنظیمات فروشگاه",
  access: { read: publicRead, update: adminOnly },
  admin: { group: "مدیریت", },
  fields: payloadFields(storeSettingsEntity).all(),
};
