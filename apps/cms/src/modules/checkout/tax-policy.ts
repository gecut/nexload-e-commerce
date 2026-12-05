import type { orderEntity } from "@repo/schema/orders/order";
import type { z } from "zod";

import type { StoreSettings } from "../settings/store-settings";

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

/** The order's `taxSnapshot` group. The group is nullable, which its inferred type does not show. */
export type TaxSnapshot = NonNullable<z.output<typeof orderEntity.fields.taxSnapshot.schema>>;

const BASIS_POINTS = 10_000;

/** Integer division rounded half up, for non-negative operands. */
function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((numerator * 2 + denominator) / (denominator * 2));
}

/** Computes the VAT on the discounted goods subtotal in integer Toman. */
export function computeTax({ discountedSubtotal, tax, }: TaxInput): TaxResult {
  if (!tax.enabled || tax.rateBasisPoints === 0) return { addedToTotal: 0, snapshot: null, taxAmount: 0, };

  const numerator = discountedSubtotal * tax.rateBasisPoints;

  if (!Number.isSafeInteger(numerator * 2)) throw new Error("TAX_INPUT_UNSAFE");

  const snapshot = { pricesIncludeTax: tax.pricesIncludeTax, rateBasisPoints: tax.rateBasisPoints, };

  if (tax.pricesIncludeTax) {
    return { addedToTotal: 0, snapshot, taxAmount: roundHalfUp(numerator, BASIS_POINTS + tax.rateBasisPoints), };
  }

  const taxAmount = roundHalfUp(numerator, BASIS_POINTS);

  return { addedToTotal: taxAmount, snapshot, taxAmount, };
}
