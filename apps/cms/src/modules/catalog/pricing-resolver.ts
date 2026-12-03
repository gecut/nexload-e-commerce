import type { ProductPricingItem, ProductPricingQuote } from "@repo/schema";

import { quoteVariantPricing } from "@repo/schema";

export function quotePricingItems(items: ProductPricingItem[]): ProductPricingQuote {
  return quoteVariantPricing(items);
}
