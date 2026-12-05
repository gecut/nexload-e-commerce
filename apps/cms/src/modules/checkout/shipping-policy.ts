import type { shippingPaymentModes } from "@repo/schema/checkout/shipping-method";

import { match } from "ts-pattern";

import { findProvince, type ProvinceCode } from "@nexload-sdk/persian/geo";
import { normalizePersianText } from "@nexload-sdk/persian/text";

export type ShippingRule = {
  active: boolean;
  freeAbove: number | null;
  id: number;
  maximumOrderAmount: number | null;
  minimumItemCount: number | null;
  minimumOrderAmount: number | null;
  paymentMode: (typeof shippingPaymentModes)[number];
  price: number;
  provinces: ProvinceCode[];
  sortOrder: number;
};

export type ShippingContext = {
  discountedSubtotal: number;
  globalFreeThreshold: number | null;
  /** The sum of line quantities. */
  itemCount: number;
  provinceCode: ProvinceCode | null;
};

const PROVINCE_WORD = /^استان\s+/u;

/** Resolves free-text province input, such as «استان تهران», to a province code. */
export function resolveProvinceCode(text: string): ProvinceCode | null {
  const normalized = normalizePersianText(text).replace(PROVINCE_WORD, "");

  return findProvince(normalized)?.code ?? null;
}

function matches(method: ShippingRule, context: ShippingContext): boolean {
  const { discountedSubtotal, itemCount, provinceCode } = context;

  if (method.provinces.length > 0 && (provinceCode === null || !method.provinces.includes(provinceCode))) return false;
  if (method.minimumOrderAmount !== null && discountedSubtotal < method.minimumOrderAmount) return false;
  if (method.maximumOrderAmount !== null && discountedSubtotal > method.maximumOrderAmount) return false;
  if (method.minimumItemCount !== null && itemCount < method.minimumItemCount) return false;

  return true;
}

/** Active methods that match the context, sorted by sortOrder, then id. */
export function availableShippingMethods<T extends ShippingRule>(methods: T[], context: ShippingContext): T[] {
  return methods
    .filter((method) => method.active && matches(method, context))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
}

/**
 * What checkout charges for a method before the free-shipping rule: a pay-on-delivery method is paid
 * at the door, so checkout charges nothing and offers no threshold.
 */
function checkoutCharge(method: ShippingRule, context: ShippingContext): { freeThreshold: number | null; price: number } {
  return match(method.paymentMode)
    .with("pay-on-delivery", () => ({ freeThreshold: null, price: 0, }))
    .with("prepaid", () => ({ freeThreshold: method.freeAbove ?? context.globalFreeThreshold, price: method.price, }))
    .exhaustive();
}

export function shippingCost(method: ShippingRule, context: ShippingContext): number {
  const { freeThreshold, price, } = checkoutCharge(method, context);

  return freeThreshold !== null && context.discountedSubtotal >= freeThreshold ? 0 : price;
}

/** How much more the customer must spend for free shipping; null when the method offers none. */
export function freeShippingGap(method: ShippingRule, context: ShippingContext): number | null {
  const { freeThreshold, } = checkoutCharge(method, context);

  return freeThreshold === null ? null : Math.max(0, freeThreshold - context.discountedSubtotal);
}

/**
 * Fills the carrier link template; every «{code}» becomes the encoded tracking code.
 * No CMS caller yet: the storefront tracking link consumes it (P09-T6J, P16).
 */
export function trackingUrl(template: string | null, code: string | null): string | null {
  if (template === null || code === null) return null;

  return template.replaceAll("{code}", encodeURIComponent(code));
}
