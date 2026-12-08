import { computeVat, } from "@repo/schema/checkout/tax-policy";

import type { TaxSnapshot } from "@/modules/orders";
import type { StoreSettings } from "@/modules/settings";

export type TaxSettings = StoreSettings["tax"];

export type TaxInput = {
  /** The goods subtotal after discounts, in Toman. Shipping is not taxed. */
  discountedSubtotal: number;
  tax: TaxSettings;
};

export type TaxResult = {
  /** The amount the tax adds to the order total: the tax when exclusive, 0 when inclusive. */
  addedToTotal: number;
  /** The rate the order applied, for its `taxSnapshot`; null when no tax applies (disabled or a 0 rate). */
  snapshot: TaxSnapshot | null;
  taxAmount: number;
};

/** Computes the VAT on the discounted goods subtotal in integer Toman. */
export function computeTax({ discountedSubtotal, tax, }: TaxInput): TaxResult {
  return computeVat({ taxableAmount: discountedSubtotal, tax, });
}
