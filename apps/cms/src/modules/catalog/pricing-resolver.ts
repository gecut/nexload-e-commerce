import { quoteVariantPricing } from "@repo/schema";

import type { ProductPricingItem, ProductPricingQuote } from "@repo/schema";

export function quotePricingItems(items: ProductPricingItem[]): ProductPricingQuote {
  return quoteVariantPricing(items);
}
