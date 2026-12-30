import { activeSale, type ProductPricingLineQuote, quoteVariantPricing } from "@repo/contracts/product-pricing";

import type { AwaitedProduct } from "./awaited.types";

export type PurchaseVariant = AwaitedProduct["variants"][number];

/** One stop of the quantity ruler: from this many units on, one unit costs this much. */
export type PriceStop = { minimumQuantity: number; unitPrice: number };

/** The variants the page lists: a sold-out one stays, so a customer can see it and ask for it. */
export function offeredVariants(variants: readonly PurchaseVariant[]): PurchaseVariant[] {
  return variants.filter((variant) => variant.active);
}

export function isSoldOut(variant: PurchaseVariant): boolean {
  return variant.stockQuantity <= 0;
}

/** The listed variant with this id, else the first one to buy now, else the first one listed. */
export function selectedVariant(
  variants: readonly PurchaseVariant[],
  selectedId: string,
): PurchaseVariant | undefined {
  const offered = offeredVariants(variants);

  return (
    offered.find((variant) => String(variant.id) === selectedId) ??
    offered.find((variant) => !isSoldOut(variant)) ??
    offered[0]
  );
}

/**
 * Stock at or below this count shows the low-stock copy. It matches the
 * commerce policy default `inventory.lowStockThreshold` (5); the product
 * contract does not carry the policy value.
 */
const LOW_STOCK_THRESHOLD = 5;

export function isLowStock(variant: PurchaseVariant): boolean {
  return variant.stockQuantity <= LOW_STOCK_THRESHOLD;
}

/**
 * The most a customer can pick: the stock. The product contract does not carry
 * `cart.maxQuantityPerLine`; the server enforces it.
 */
export function maxQuantity(variant: PurchaseVariant): number {
  return variant.stockQuantity;
}

/** What `quantity` units of the variant cost at `now`, by the price rule the server uses for the cart and the order. */
export function variantQuote(variant: PurchaseVariant, quantity: number, now: Date): ProductPricingLineQuote {
  const [quote] = quoteVariantPricing(
    [
      {
        baseUnitPrice: variant.price,
        // The rule refuses tiers out of order, and a render must not throw.
        pricingTiers: variant.pricingTiers.toSorted((a, b) => a.minimumQuantity - b.minimumQuantity),
        quantity,
        sale: variant.sale,
        variantId: Number(variant.id),
      },
    ],
    now,
  ).lineQuotes;

  if (!quote) throw new Error("A quote of one variant must have one line");

  return quote;
}

/** The end of the variant's sale while it runs at `now`, else null. */
export function saleEnd(variant: PurchaseVariant, now: Date): null | string {
  return activeSale(variant.sale, now)?.endsAt ?? null;
}

/**
 * The unit price of one piece and of every tier that is really cheaper than the stop before it. During a sale a tier above
 * the sale price gives nothing, so it is no stop.
 */
export function priceStops(variant: PurchaseVariant, now: Date): PriceStop[] {
  const quantities = [1, ...variant.pricingTiers.map((tier) => tier.minimumQuantity).sort((a, b) => a - b)];

  return quantities.reduce<PriceStop[]>((stops, minimumQuantity) => {
    const unitPrice = variantQuote(variant, minimumQuantity, now).effectiveUnitPrice;
    const previous = stops.at(-1);

    return previous && unitPrice >= previous.unitPrice ? stops : [...stops, { minimumQuantity, unitPrice }];
  }, []);
}
