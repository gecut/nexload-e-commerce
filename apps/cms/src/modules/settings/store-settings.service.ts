import type { PayloadRequest } from "payload";
import type { z } from "zod";

import {
  storeSettingsBounds,
  storeSettingsDefaults,
  storeSettingsTaxDefaults,
  storeSettingsTrustCode,
  storeSettingsTrustPairs,
} from "@repo/schema/content/store-settings";

import {
  readSettingsGlobal,
  settingBoolean,
  settingGroup,
  settingInteger,
  settingNullableText,
  settingText,
} from "./value.schema";

const bounds = storeSettingsBounds;
const defaults = storeSettingsDefaults;

// A trust value that breaks the entity's pattern or length reads as null, as if it was never set.
function settingTrustCode() {
  return settingNullableText().transform((value,) => (
    value !== null
    && value.length <= storeSettingsTrustCode.maxLength
    && storeSettingsTrustCode.pattern.test(value,)
      ? value
      : null
  ),);
}

type TrustSettings = Record<(typeof storeSettingsTrustPairs)[number]["code" | "id"], string | null>;

// A badge needs both its id and its code; a half pair reads as null for both fields.
function dropHalfTrustPairs(trust: TrustSettings,): TrustSettings {
  const result = { ...trust, };

  for (const pair of storeSettingsTrustPairs) {
    if (trust[pair.id] === null || trust[pair.code] === null) {
      result[pair.id] = null;
      result[pair.code] = null;
    }
  }

  return result;
}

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
  productPage: settingGroup({
    purchaseNotes: settingNullableText(),
    careGuide: settingNullableText(),
  },),
  trust: settingGroup({
    enamadId: settingTrustCode(),
    enamadCode: settingTrustCode(),
    samandehiId: settingTrustCode(),
    samandehiCode: settingTrustCode(),
  },).transform(dropHalfTrustPairs,),
},);

export type StoreSettings = z.infer<typeof storeSettingsSchema>;

export function parseStoreSettings(raw: unknown,): StoreSettings {
  return storeSettingsSchema.parse(raw,);
}

export async function readStoreSettings(req: PayloadRequest,): Promise<StoreSettings> {
  return readSettingsGlobal(req, "store-settings", parseStoreSettings,);
}
