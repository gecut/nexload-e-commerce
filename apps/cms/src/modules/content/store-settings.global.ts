import type { GlobalConfig } from "payload";

import { storeSettingsEntity } from "@repo/schema/content/store-settings";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly, publicRead } from "../../shared/lib/principal.access";
import { storeSettingsTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";
import { validateTrustBadgePairs } from "./store-settings.hooks";

export const StoreSettingsGlobal: GlobalConfig = {
  slug: "store-settings",
  label: "تنظیمات فروشگاه",
  access: { read: publicRead, update: adminOnly },
  admin: { group: "مدیریت", },
  fields: payloadFields(storeSettingsEntity).all(),
  hooks: {
    ...revalidator.globalHooks("store-settings", {
      tags: storeSettingsTags,
    },),
    beforeValidate: [validateTrustBadgePairs],
  },
};
