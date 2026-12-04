import type { PayloadRequest } from "payload";

import { commercePolicyDefaults } from "@repo/schema/settings/commerce-policy";

import {
  settingBoolean,
  settingEnum,
  settingEnumList,
  settingGroup,
  settingInteger,
  settingNullableMoney,
  settingRelationIds,
  settingText,
} from "./_setting-values";

type ReturnReason = "change-of-mind" | "defect" | "size" | "wrong-item";
type ShippingPayer = "customer" | "shop";

export type CommercePolicy = {
  cancellation: { customerCancelUntil: "paid" | "pending-payment", reasonRequired: boolean }
  cart: { cartLifetimeDays: number, maxQuantityPerLine: number }
  inventory: { hideOutOfStock: boolean, lowStockThreshold: number }
  returns: {
    acceptedReasons: ReturnReason[]
    changeOfMindShippingPaidBy: ShippingPayer
    conditionText: string
    defectShippingPaidBy: ShippingPayer
    enabled: boolean
    excludeCustomMade: boolean
    excludedCategoryIds: number[]
    windowDays: number
    windowStartsAt: "delivered" | "shipped"
  }
  reviews: { approvalRequired: boolean, buyersOnly: boolean, storeReviewsEnabled: boolean }
  shipping: { freeShippingThreshold: number | null }
};

const defaults = commercePolicyDefaults;
const returnReasons = [
  "defect",
  "wrong-item",
  "size",
  "change-of-mind",
] as const satisfies readonly ReturnReason[];
const shippingPayers = ["shop", "customer",] as const satisfies readonly ShippingPayer[];

// Bounds mirror `commercePolicyEntity` in packages/schema.
const commercePolicySchema = settingGroup({
  returns: settingGroup({
    enabled: settingBoolean(defaults.returns.enabled,),
    windowDays: settingInteger({ minimum: 0, maximum: 60, }, defaults.returns.windowDays,),
    windowStartsAt: settingEnum(["delivered", "shipped",], defaults.returns.windowStartsAt,),
    conditionText: settingText(defaults.returns.conditionText, 1000,),
    excludedCategories: settingRelationIds(),
    excludeCustomMade: settingBoolean(defaults.returns.excludeCustomMade,),
    defectShippingPaidBy: settingEnum(shippingPayers, defaults.returns.defectShippingPaidBy,),
    changeOfMindShippingPaidBy: settingEnum(shippingPayers, defaults.returns.changeOfMindShippingPaidBy,),
    acceptedReasons: settingEnumList(returnReasons, defaults.returns.acceptedReasons,),
  },).transform(({ excludedCategories, ...returns }) => ({ ...returns, excludedCategoryIds: excludedCategories, }),),
  cancellation: settingGroup({
    customerCancelUntil: settingEnum(["pending-payment", "paid",], defaults.cancellation.customerCancelUntil,),
    reasonRequired: settingBoolean(defaults.cancellation.reasonRequired,),
  },),
  shipping: settingGroup({ freeShippingThreshold: settingNullableMoney(), },),
  reviews: settingGroup({
    buyersOnly: settingBoolean(defaults.reviews.buyersOnly,),
    storeReviewsEnabled: settingBoolean(defaults.reviews.storeReviewsEnabled,),
    approvalRequired: settingBoolean(defaults.reviews.approvalRequired,),
  },),
  inventory: settingGroup({
    lowStockThreshold: settingInteger({ minimum: 0, maximum: 100_000, }, defaults.inventory.lowStockThreshold,),
    hideOutOfStock: settingBoolean(defaults.inventory.hideOutOfStock,),
  },),
  cart: settingGroup({
    maxQuantityPerLine: settingInteger({ minimum: 1, maximum: 10_000, }, defaults.cart.maxQuantityPerLine,),
    cartLifetimeDays: settingInteger({ minimum: 1, maximum: 365, }, defaults.cart.cartLifetimeDays,),
  },),
},);

export function parseCommercePolicy(raw: unknown,): CommercePolicy {
  return commercePolicySchema.parse(raw,);
}

export async function readCommercePolicy(req: PayloadRequest,): Promise<CommercePolicy> {
  const raw = await req.payload.findGlobal({
    slug: "commerce-policy",
    depth: 0,
    overrideAccess: true,
    req,
  },);

  return parseCommercePolicy(raw,);
}
