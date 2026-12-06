import type { AwaitedProduct } from "./awaited.types";

export type PurchaseVariant = AwaitedProduct["variants"][number];
export type PurchaseTier = PurchaseVariant["pricingTiers"][number];

/** Variants a customer can buy: active and with stock. */
export function availableVariants(
  variants: readonly PurchaseVariant[],
): PurchaseVariant[] {
  return variants.filter(
    (variant) => variant.active && variant.stockQuantity > 0,
  );
}

/** The available variant with this id, or the first available one. */
export function selectedVariant(
  variants: readonly PurchaseVariant[],
  selectedId: string,
): PurchaseVariant | undefined {
  const available = availableVariants(variants);

  return (
    available.find((variant) => String(variant.id) === selectedId) ??
    available[0]
  );
}

export function isOutOfStock(variants: readonly PurchaseVariant[]): boolean {
  return availableVariants(variants).length === 0;
}

/**
 * Stock at or below this count shows the low-stock copy. It matches the
 * commerce policy default `inventory.lowStockThreshold` (5); the product
 * contract does not carry the policy value.
 */
export const LOW_STOCK_THRESHOLD = 5;

/**
 * The most a customer can pick: the stock. The product contract does not carry
 * `cart.maxQuantityPerLine`; the server enforces it.
 */
export function maxQuantity(variant: PurchaseVariant): number {
  return variant.stockQuantity;
}

/** The variant's tiers, lowest minimum quantity first. */
export function sortedTiers(variant: PurchaseVariant): PurchaseTier[] {
  return [...variant.pricingTiers].sort(
    (a, b) => a.minimumQuantity - b.minimumQuantity,
  );
}

/** The highest tier whose minimum the quantity reaches. */
export function activeTier(
  variant: PurchaseVariant,
  quantity: number,
): PurchaseTier | undefined {
  return sortedTiers(variant).findLast(
    (tier) => quantity >= tier.minimumQuantity,
  );
}

export function unitPrice(variant: PurchaseVariant, quantity: number): number {
  return activeTier(variant, quantity)?.unitPrice ?? variant.price;
}

/** The line total before the item is in the cart; the cart owns the in-cart total. */
export function lineTotal(variant: PurchaseVariant, quantity: number): number {
  return unitPrice(variant, quantity) * quantity;
}
