import type { PayloadRequest } from "payload";
import type { z } from "zod";

import {
  commercePolicyBounds,
  commercePolicyDefaults,
  customerCancelStages,
  returnReasons,
  returnWindowStarts,
  shippingPayers,
} from "@repo/schema/settings/commerce-policy";

import {
  readSettingsGlobal,
  settingBoolean,
  settingEnum,
  settingEnumList,
  settingGroup,
  settingInteger,
  settingNullableMoney,
  settingRelationIds,
  settingText,
} from "./_setting-values";

const bounds = commercePolicyBounds;
const defaults = commercePolicyDefaults;

const commercePolicySchema = settingGroup({
  returns: settingGroup({
    enabled: settingBoolean(defaults.returns.enabled,),
    windowDays: settingInteger(bounds.returns.windowDays, defaults.returns.windowDays,),
    windowStartsAt: settingEnum(returnWindowStarts, defaults.returns.windowStartsAt,),
    conditionText: settingText(defaults.returns.conditionText, bounds.returns.conditionText.maxLength,),
    excludedCategories: settingRelationIds(),
    excludeCustomMade: settingBoolean(defaults.returns.excludeCustomMade,),
    defectShippingPaidBy: settingEnum(shippingPayers, defaults.returns.defectShippingPaidBy,),
    changeOfMindShippingPaidBy: settingEnum(shippingPayers, defaults.returns.changeOfMindShippingPaidBy,),
    acceptedReasons: settingEnumList(returnReasons, defaults.returns.acceptedReasons,),
  },).transform(({ excludedCategories, ...returns }) => ({ ...returns, excludedCategoryIds: excludedCategories, }),),
  cancellation: settingGroup({
    customerCancelUntil: settingEnum(customerCancelStages, defaults.cancellation.customerCancelUntil,),
    reasonRequired: settingBoolean(defaults.cancellation.reasonRequired,),
  },),
  shipping: settingGroup({ freeShippingThreshold: settingNullableMoney(), },),
  reviews: settingGroup({
    buyersOnly: settingBoolean(defaults.reviews.buyersOnly,),
    storeReviewsEnabled: settingBoolean(defaults.reviews.storeReviewsEnabled,),
    approvalRequired: settingBoolean(defaults.reviews.approvalRequired,),
  },),
  inventory: settingGroup({
    lowStockThreshold: settingInteger(bounds.inventory.lowStockThreshold, defaults.inventory.lowStockThreshold,),
    hideOutOfStock: settingBoolean(defaults.inventory.hideOutOfStock,),
  },),
  cart: settingGroup({
    maxQuantityPerLine: settingInteger(bounds.cart.maxQuantityPerLine, defaults.cart.maxQuantityPerLine,),
    cartLifetimeDays: settingInteger(bounds.cart.cartLifetimeDays, defaults.cart.cartLifetimeDays,),
  },),
},);

export type CommercePolicy = z.infer<typeof commercePolicySchema>;

/** The last order status at which a customer may still cancel. */
export type CustomerCancelUntil = CommercePolicy["cancellation"]["customerCancelUntil"];

export function parseCommercePolicy(raw: unknown,): CommercePolicy {
  return commercePolicySchema.parse(raw,);
}

export async function readCommercePolicy(req: PayloadRequest,): Promise<CommercePolicy> {
  return readSettingsGlobal(req, "commerce-policy", parseCommercePolicy,);
}
