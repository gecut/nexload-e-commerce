import { quoteProductPricing } from "@repo/schema";

import type { PricingTier, PricingTierPrice } from "../../generated/payload-types";
import type {
  ProductPricingItem,
  ProductPricingLineQuote,
  PricingTier as DomainPricingTier,
  PricingTierPrice as DomainPricingTierPrice,
} from "@repo/schema";
import type { PayloadRequest } from "payload";

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

function toDomainTier(tier: PricingTier): DomainPricingTier {
  return {
    active: tier.active === true,
    id: tier.id,
    maximumQuantity: tier.maximumQuantity ?? null,
    minimumQuantity: tier.minimumQuantity,
    productId: relationId(tier.product),
  };
}

function toDomainPrice(price: PricingTierPrice): DomainPricingTierPrice {
  return {
    pricingTierId: relationId(price.pricingTier),
    unitPrice: price.unitPrice,
    variantId: relationId(price.variant),
  };
}

export type LoadedProductPricing = {
  tierPrices: DomainPricingTierPrice[]
  tiers: DomainPricingTier[]
};

export async function loadProductPricing(
  req: PayloadRequest,
  productIds: number[],
): Promise<LoadedProductPricing> {
  const uniqueProductIds = [...new Set(productIds)].sort((left, right) => left - right);
  if (uniqueProductIds.length === 0) return { tierPrices: [], tiers: [], };
  const tiersResult = await req.payload.find({
    collection: "pricing-tiers",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    sort: "minimumQuantity",
    user: req.user,
    where: {
      and: [
        { product: { in: uniqueProductIds, }, },
        { active: { equals: true, }, },
      ],
    },
  });
  const tiers = tiersResult.docs.map(toDomainTier);
  if (tiers.length === 0) return { tierPrices: [], tiers, };
  const pricesResult = await req.payload.find({
    collection: "pricing-tier-prices",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: { pricingTier: { in: tiers.map((tier) => tier.id), }, },
  });
  return {
    tierPrices: pricesResult.docs.map(toDomainPrice),
    tiers,
  };
}

export type CommercePricingQuote = {
  lineQuotes: ProductPricingLineQuote[]
  subtotal: number
};

export async function quotePricingItems(
  req: PayloadRequest,
  items: ProductPricingItem[],
): Promise<CommercePricingQuote> {
  const pricing = await loadProductPricing(
    req,
    items.map((item) => item.productId),
  );
  const grouped = new Map<number, Array<{ index: number; item: ProductPricingItem }>>();
  items.forEach((item, index) => {
    const productItems = grouped.get(item.productId) ?? [];
    productItems.push({ index, item, });
    grouped.set(item.productId, productItems);
  });
  const lineQuotes = new Array<ProductPricingLineQuote>(items.length);
  let subtotal = 0;
  for (const [productId, entries] of grouped) {
    const quote = quoteProductPricing(
      entries.map(({ item, }) => item),
      pricing.tiers.filter((tier) => tier.productId === productId),
      pricing.tierPrices,
    );
    subtotal += quote.subtotal;
    quote.lineQuotes.forEach((line, index) => {
      const targetIndex = entries[index]?.index;
      if (targetIndex !== undefined) lineQuotes[targetIndex] = line;
    });
  }
  return { lineQuotes, subtotal, };
}
