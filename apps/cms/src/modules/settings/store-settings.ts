import type { PayloadRequest } from "payload";

import { storeSettingsTaxDefaults } from "@repo/schema/content/store-settings";

import {
  settingBoolean,
  settingGroup,
  settingInteger,
  settingNullableText,
  settingText,
} from "./_setting-values";

export type StoreSettingsValues = {
  orderNumberPrefix: string
  paymentTimeoutMinutes: number
  storeName: string
  supportEmail: string | null
  supportPhone: string | null
  tax: { enabled: boolean, pricesIncludeTax: boolean, rateBasisPoints: number }
  trust: {
    enamadCode: string | null
    enamadId: string | null
    samandehiCode: string | null
    samandehiId: string | null
  }
};

// Bounds and defaults mirror `storeSettingsEntity` in packages/schema.
const storeSettingsSchema = settingGroup({
  storeName: settingText("کلاهت‌باکس",),
  supportPhone: settingNullableText(),
  supportEmail: settingNullableText(),
  orderNumberPrefix: settingText("NX", 12,),
  paymentTimeoutMinutes: settingInteger({ minimum: 5, maximum: 120, }, 15,),
  tax: settingGroup({
    enabled: settingBoolean(storeSettingsTaxDefaults.enabled,),
    rateBasisPoints: settingInteger({ minimum: 0, maximum: 10_000, }, storeSettingsTaxDefaults.rateBasisPoints,),
    pricesIncludeTax: settingBoolean(storeSettingsTaxDefaults.pricesIncludeTax,),
  },),
  trust: settingGroup({
    enamadId: settingNullableText(),
    enamadCode: settingNullableText(),
    samandehiId: settingNullableText(),
    samandehiCode: settingNullableText(),
  },),
},);

export function parseStoreSettings(raw: unknown,): StoreSettingsValues {
  return storeSettingsSchema.parse(raw,);
}

export async function readStoreSettings(req: PayloadRequest,): Promise<StoreSettingsValues> {
  const raw = await req.payload.findGlobal({
    slug: "store-settings",
    depth: 0,
    overrideAccess: true,
    req,
  },);

  return parseStoreSettings(raw,);
}
