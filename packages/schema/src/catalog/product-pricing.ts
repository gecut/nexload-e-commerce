export type PricingSource = "base" | "tier";

export type VariantPricingTier = {
  discountBasisPoints: number
  minimumQuantity: number
};

export type ProductPricingItem = {
  baseUnitPrice: number
  pricingTiers: VariantPricingTier[]
  quantity: number
  variantId: number
};

export type ProductPricingLineQuote = ProductPricingItem & {
  appliedTier: VariantPricingTier | null
  effectiveUnitPrice: number
  lineTotal: number
  nextTier: VariantPricingTier | null
  pricingSource: PricingSource
  savingsPerUnit: number
};

export type ProductPricingQuote = {
  lineQuotes: ProductPricingLineQuote[]
  subtotal: number
};

export type PricingConfigurationErrorCode
  = | "DUPLICATE_TIER"
    | "INVALID_MONEY"
    | "INVALID_QUANTITY"
    | "INVALID_TIER";

export class PricingConfigurationError extends Error {
  readonly code: PricingConfigurationErrorCode;

  constructor (
    code: PricingConfigurationErrorCode, message: string
  ) {
    super(message);
    this.name = "PricingConfigurationError";
    this.code = code;
  }
}

function assertMoney (
  value: number, label: string
): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new PricingConfigurationError(
      "INVALID_MONEY", `${label} must be a non-negative safe integer in minor units.`
    );
  }
}

function assertQuantity (value: number): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new PricingConfigurationError(
      "INVALID_QUANTITY", "Product item quantity must be a positive safe integer."
    );
  }
}

export function validateVariantPricingTiers (tiers: VariantPricingTier[]): void {
  const seenMinimumQuantities = new Set<number>();
  let previousMinimumQuantity = 0;
  for (const tier of tiers) {
    if (!Number.isSafeInteger(tier.minimumQuantity) || tier.minimumQuantity < 1) {
      throw new PricingConfigurationError(
        "INVALID_TIER", "Tier minimum quantity must be a positive safe integer."
      );
    }
    if (!Number.isSafeInteger(tier.discountBasisPoints)
      || tier.discountBasisPoints < 1
      || tier.discountBasisPoints > 10_000) {
      throw new PricingConfigurationError(
        "INVALID_TIER", "Tier discount basis points must be between 1 and 10,000."
      );
    }
    if (seenMinimumQuantities.has(tier.minimumQuantity)) {
      throw new PricingConfigurationError(
        "DUPLICATE_TIER", "Tier minimum quantities must be unique."
      );
    }
    if (tier.minimumQuantity <= previousMinimumQuantity) {
      throw new PricingConfigurationError(
        "INVALID_TIER", "Tier minimum quantities must be strictly increasing."
      );
    }
    seenMinimumQuantities.add(tier.minimumQuantity);
    previousMinimumQuantity = tier.minimumQuantity;
  }
}

function sortTiers (tiers: VariantPricingTier[]): VariantPricingTier[] {
  return [...tiers].sort((
    left, right
  ) => left.minimumQuantity - right.minimumQuantity);
}

function findSelectedTier (
  tiers: VariantPricingTier[],
  quantity: number
): VariantPricingTier | null {
  return sortTiers(tiers)
    .filter((tier) => tier.minimumQuantity <= quantity)
    .at(-1) ?? null;
}

function findNextTier (
  tiers: VariantPricingTier[],
  quantity: number
): VariantPricingTier | null {
  return sortTiers(tiers).find((tier) => tier.minimumQuantity > quantity) ?? null;
}

function discountedUnitPrice (
  baseUnitPrice: number, tier: VariantPricingTier
): number {
  const discounted = BigInt(baseUnitPrice) * BigInt(10_000 - tier.discountBasisPoints) / 10_000n;
  if (discounted > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new PricingConfigurationError(
      "INVALID_MONEY", "Discounted unit price exceeds the safe integer range."
    );
  }
  return Number(discounted);
}

export function minimumVariantTierPrice (
  baseUnitPrice: number,
  tiers: VariantPricingTier[]
): number | null {
  assertMoney(
    baseUnitPrice, "Base unit price"
  );
  validateVariantPricingTiers(tiers);
  const bestTier = tiers.reduce<VariantPricingTier | null>(
    (
      best, tier
    ) => (
      best === null || tier.discountBasisPoints > best.discountBasisPoints ? tier : best
    ), null
  );
  return bestTier === null
    ? null
    : discountedUnitPrice(
      baseUnitPrice, bestTier
    );
}

export function quoteVariantPricing (productItems: ProductPricingItem[]): ProductPricingQuote {
  let subtotal = 0;
  const lineQuotes = productItems.map((item): ProductPricingLineQuote => {
    assertQuantity(item.quantity);
    assertMoney(
      item.baseUnitPrice, "Base unit price"
    );
    validateVariantPricingTiers(item.pricingTiers);
    const appliedTier = findSelectedTier(
      item.pricingTiers, item.quantity
    );
    const effectiveUnitPrice = appliedTier === null
      ? item.baseUnitPrice
      : discountedUnitPrice(
        item.baseUnitPrice, appliedTier
      );
    const lineTotal = effectiveUnitPrice * item.quantity;
    assertMoney(
      lineTotal, "Line total"
    );
    subtotal += lineTotal;
    assertMoney(
      subtotal, "Subtotal"
    );

    return {
      ...item,
      appliedTier,
      effectiveUnitPrice,
      lineTotal,
      nextTier: findNextTier(
        item.pricingTiers, item.quantity
      ),
      pricingSource: appliedTier === null ? "base" : "tier",
      savingsPerUnit: item.baseUnitPrice - effectiveUnitPrice,
    };
  });

  return { lineQuotes, subtotal, };
}
