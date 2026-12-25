import type { GlobalConfig } from "payload";

import { storeSettingsEntity } from "@repo/schema/content/store-settings";

import { revalidator, storeSettingsTags } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { validateTrustBadgePairs } from "./_trust-badges.before-validate";

export const StoreSettingsGlobal: GlobalConfig = {
  slug: "store-settings",
  label: "مشخصات فروشگاه",
  access: { read: publicRead, update: adminOnly },
  admin: {
    description: "نام فروشگاه، مهلت پرداخت، مالیات و نمادهای اعتماد.",
    hidden: hiddenUnlessAdmin,
  },
  fields: payloadFields(storeSettingsEntity).all(),
  hooks: {
    ...revalidator.globalHooks("store-settings", {
      tags: storeSettingsTags,
    },),
    beforeValidate: [validateTrustBadgePairs],
  },
};
