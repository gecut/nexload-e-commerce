import { match } from "ts-pattern";

import { findProvince } from "@nexload-sdk/persian/geo";
import { normalizePersianText } from "@nexload-sdk/persian/text";

export type ShippingRule = {
  active: boolean;
  freeAbove: number | null;
  id: number;
  maximumOrderAmount: number | null;
  minimumItemCount: number | null;
  minimumOrderAmount: number | null;
  paymentMode: "prepaid" | "pay-on-delivery";
  price: number;
  provinces: string[];
  sortOrder: number;
};

export type ShippingContext = {
  discountedSubtotal: number;
  globalFreeThreshold: number | null;
  /** The sum of line quantities. */
  itemCount: number;
  provinceCode: string | null;
};

const PROVINCE_WORD = /^استان\s+/u;

/** Resolves free-text province input, such as «استان تهران», to a province code. */
export function resolveProvinceCode(text: string): string | null {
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

/** The free-shipping threshold of a prepaid method, or null when the method has none. */
function freeThreshold(method: ShippingRule, context: ShippingContext): number | null {
  return match(method.paymentMode)
    .with("pay-on-delivery", () => null)
    .with("prepaid", () => method.freeAbove ?? context.globalFreeThreshold)
    .exhaustive();
}

export function shippingCost(method: ShippingRule, context: ShippingContext): number {
  return match(method.paymentMode)
    .with("pay-on-delivery", () => 0)
    .with("prepaid", () => {
      const threshold = freeThreshold(method, context);

      return threshold !== null && context.discountedSubtotal >= threshold ? 0 : method.price;
    })
    .exhaustive();
}

/** How much more the customer must spend for free shipping; null when the method offers none. */
export function freeShippingGap(method: ShippingRule, context: ShippingContext): number | null {
  const threshold = freeThreshold(method, context);

  return threshold === null ? null : Math.max(0, threshold - context.discountedSubtotal);
}

/** Fills the carrier link template; every «{code}» becomes the encoded tracking code. */
export function trackingUrl(template: string | null, code: string | null): string | null {
  if (template === null || code === null) return null;

  return template.replaceAll("{code}", encodeURIComponent(code));
}
