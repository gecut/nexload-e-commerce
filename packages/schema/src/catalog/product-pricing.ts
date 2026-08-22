export type PricingSource = "base" | "tier";

export type ProductPricingItem = {
  baseUnitPrice: number
  productId: number
  quantity: number
  variantId: number
};

export type PricingTier = {
  active: boolean
  id: number
  maximumQuantity: number | null
  minimumQuantity: number
  productId: number
};

export type PricingTierPrice = {
  pricingTierId: number
  unitPrice: number
  variantId: number
};

export type ProductPricingLineQuote = ProductPricingItem & {
  appliedTier: PricingTier | null
  effectiveUnitPrice: number
  lineTotal: number
  nextTier: PricingTier | null
  pricingSource: PricingSource
  savingsPerUnit: number
};

export type ProductPricingQuote = {
  lineQuotes: ProductPricingLineQuote[]
  selectedTier: PricingTier | null
  subtotal: number
};

export type PricingConfigurationErrorCode
  = | "AMBIGUOUS_TIER"
    | "DUPLICATE_TIER_PRICE"
    | "INVALID_ID"
    | "INVALID_MONEY"
    | "INVALID_PRODUCT_ITEMS"
    | "INVALID_QUANTITY"
    | "INVALID_TIER_RANGE"
    | "MISSING_TIER_PRICE";

export class PricingConfigurationError extends Error {
  readonly code: PricingConfigurationErrorCode;

  constructor (
    code: PricingConfigurationErrorCode,
    message: string
  ) {
    super(message);
    this.name = "PricingConfigurationError";
    this.code = code;
  }
}

function assertMoney (
  value: number,
  label: string
): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new PricingConfigurationError(
      "INVALID_MONEY", `${label} must be a non-negative safe integer in minor units.`
    );
  }
}

function assertIdentifier (
  value: number,
  label: string
): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new PricingConfigurationError(
      "INVALID_ID", `${label} must be a positive safe integer.`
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

export function validatePricingTierRange (tier: Pick<PricingTier, "maximumQuantity" | "minimumQuantity">): void {
  if (!Number.isSafeInteger(tier.minimumQuantity) || tier.minimumQuantity < 1) {
    throw new PricingConfigurationError(
      "INVALID_TIER_RANGE", "Tier minimum quantity must be a positive safe integer."
    );
  }

  if (tier.maximumQuantity !== null && (
    !Number.isSafeInteger(tier.maximumQuantity)
    || tier.maximumQuantity < tier.minimumQuantity
  )) {
    throw new PricingConfigurationError(
      "INVALID_TIER_RANGE", "Tier maximum quantity must be greater than or equal to its minimum."
    );
  }
}

function tierMatchesQuantity (
  tier: PricingTier,
  quantity: number
): boolean {
  return tier.minimumQuantity <= quantity
    && (tier.maximumQuantity === null || quantity <= tier.maximumQuantity);
}

function findSelectedTier (
  tiers: PricingTier[],
  quantity: number
): PricingTier | null {
  const matchingTiers = tiers.filter((tier) => tierMatchesQuantity(
    tier, quantity
  ));

  if (matchingTiers.length > 1) {
    throw new PricingConfigurationError(
      "AMBIGUOUS_TIER", "More than one active pricing tier matches the product quantity."
    );
  }

  return matchingTiers[0] ?? null;
}

function findNextTier (
  tiers: PricingTier[],
  quantity: number
): PricingTier | null {
  return tiers
    .filter((tier) => tier.minimumQuantity > quantity)
    .sort((
      left, right
    ) => left.minimumQuantity - right.minimumQuantity)[0] ?? null;
}

function priceForVariant (
  tier: PricingTier,
  variantId: number,
  tierPrices: PricingTierPrice[]
): number {
  const matchingPrices = tierPrices.filter((price) => (
    price.pricingTierId === tier.id && price.variantId === variantId
  ));

  if (matchingPrices.length === 0) {
    throw new PricingConfigurationError(
      "MISSING_TIER_PRICE", `Active pricing tier ${tier.id} has no price for variant ${variantId}.`
    );
  }
  if (matchingPrices.length > 1) {
    throw new PricingConfigurationError(
      "DUPLICATE_TIER_PRICE", `Active pricing tier ${tier.id} has duplicate prices for variant ${variantId}.`
    );
  }

  const unitPrice = matchingPrices[0]?.unitPrice;
  if (unitPrice === undefined) {
    throw new PricingConfigurationError(
      "MISSING_TIER_PRICE", `Active pricing tier ${tier.id} has no price for variant ${variantId}.`
    );
  }
  assertMoney(
    unitPrice, "Tier unit price"
  );
  return unitPrice;
}

export function quoteProductPricing (
  productItems: ProductPricingItem[],
  tiers: PricingTier[],
  tierPrices: PricingTierPrice[]
): ProductPricingQuote {
  if (productItems.length === 0) {
    return { lineQuotes: [], selectedTier: null, subtotal: 0, };
  }

  const productId = productItems[0]?.productId;
  if (productId === undefined || productItems.some((item) => item.productId !== productId)) {
    throw new PricingConfigurationError(
      "INVALID_PRODUCT_ITEMS", "A product pricing quote can contain items from only one product."
    );
  }

  let totalQuantity = 0;
  for (const item of productItems) {
    assertIdentifier(
      item.productId, "Product identifier"
    );
    assertIdentifier(
      item.variantId, "Variant identifier"
    );
    assertQuantity(item.quantity);
    assertMoney(
      item.baseUnitPrice, "Base unit price"
    );
    totalQuantity += item.quantity;
    if (!Number.isSafeInteger(totalQuantity)) {
      throw new PricingConfigurationError(
        "INVALID_QUANTITY", "Total product quantity exceeds the safe integer range."
      );
    }
  }

  const activeTiers = tiers.filter((tier) => tier.active && tier.productId === productId);
  for (const tier of activeTiers) {
    assertIdentifier(
      tier.id, "Pricing tier identifier"
    );
    validatePricingTierRange(tier);
  }

  const selectedTier = findSelectedTier(
    activeTiers, totalQuantity
  );
  const nextTier = findNextTier(
    activeTiers, totalQuantity
  );
  let subtotal = 0;
  const lineQuotes = productItems.map((item): ProductPricingLineQuote => {
    const effectiveUnitPrice = selectedTier === null
      ? item.baseUnitPrice
      : priceForVariant(
        selectedTier, item.variantId, tierPrices
      );
    const lineTotal = effectiveUnitPrice * item.quantity;
    assertMoney(
      lineTotal, "Line total"
    );
    subtotal += lineTotal;
    assertMoney(
      subtotal, "Product subtotal"
    );

    return {
      ...item,
      appliedTier: selectedTier,
      effectiveUnitPrice,
      lineTotal,
      nextTier,
      pricingSource: selectedTier === null ? "base" : "tier",
      savingsPerUnit: Math.max(
        0, item.baseUnitPrice - effectiveUnitPrice
      ),
    };
  });

  return { lineQuotes, selectedTier, subtotal, };
}
