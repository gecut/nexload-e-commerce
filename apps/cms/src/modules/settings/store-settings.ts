import type { PayloadRequest } from "payload";
import type { z } from "zod";

import {
  storeSettingsBounds,
  storeSettingsDefaults,
  storeSettingsTaxDefaults,
} from "@repo/schema/content/store-settings";

import {
  readSettingsGlobal,
  settingBoolean,
  settingGroup,
  settingInteger,
  settingNullableText,
  settingText,
} from "./_setting-values";

const bounds = storeSettingsBounds;
const defaults = storeSettingsDefaults;

const storeSettingsSchema = settingGroup({
  storeName: settingText(defaults.storeName,),
  supportPhone: settingNullableText(),
  supportEmail: settingNullableText(),
  orderNumberPrefix: settingText(defaults.orderNumberPrefix, bounds.orderNumberPrefix.maxLength,),
  paymentTimeoutMinutes: settingInteger(bounds.paymentTimeoutMinutes, defaults.paymentTimeoutMinutes,),
  tax: settingGroup({
    enabled: settingBoolean(storeSettingsTaxDefaults.enabled,),
    rateBasisPoints: settingInteger(bounds.tax.rateBasisPoints, storeSettingsTaxDefaults.rateBasisPoints,),
    pricesIncludeTax: settingBoolean(storeSettingsTaxDefaults.pricesIncludeTax,),
  },),
  trust: settingGroup({
    enamadId: settingNullableText(),
    enamadCode: settingNullableText(),
    samandehiId: settingNullableText(),
    samandehiCode: settingNullableText(),
  },),
},);

export type StoreSettings = z.infer<typeof storeSettingsSchema>;

export function parseStoreSettings(raw: unknown,): StoreSettings {
  return storeSettingsSchema.parse(raw,);
}

export async function readStoreSettings(req: PayloadRequest,): Promise<StoreSettings> {
  return readSettingsGlobal(req, "store-settings", parseStoreSettings,);
}
