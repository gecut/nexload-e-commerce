import type { AwaitedProduct } from "./types";

export type PurchaseVariant = AwaitedProduct["variants"][number];
export type PurchaseTier = PurchaseVariant["pricingTiers"][number];

/** Variants a customer can buy: active and with stock. */
export function availableVariants(variants: readonly PurchaseVariant[]): PurchaseVariant[] {
  return variants.filter((variant) => variant.active && variant.stockQuantity > 0);
}

/** The available variant with this id, or the first available one. */
export function selectedVariant(
  variants: readonly PurchaseVariant[],
  selectedId: string,
): PurchaseVariant | undefined {
  const available = availableVariants(variants);

  return available.find((variant) => String(variant.id) === selectedId) ?? available[0];
}

export function isOutOfStock(variants: readonly PurchaseVariant[]): boolean {
  return availableVariants(variants).length === 0;
}

export function maxQuantity(variant: PurchaseVariant, policyMax: number): number {
  return Math.min(variant.stockQuantity, policyMax);
}

/** The variant's tiers, lowest minimum quantity first. */
export function sortedTiers(variant: PurchaseVariant): PurchaseTier[] {
  return [...variant.pricingTiers].sort((a, b) => a.minimumQuantity - b.minimumQuantity);
}

/** The highest tier whose minimum the quantity reaches. */
export function activeTier(variant: PurchaseVariant, quantity: number): PurchaseTier | undefined {
  return sortedTiers(variant).findLast((tier) => quantity >= tier.minimumQuantity);
}

export function unitPrice(variant: PurchaseVariant, quantity: number): number {
  return activeTier(variant, quantity)?.unitPrice ?? variant.price;
}

/** The line total before the item is in the cart; the cart owns the in-cart total. */
export function lineTotal(variant: PurchaseVariant, quantity: number): number {
  return unitPrice(variant, quantity) * quantity;
}
