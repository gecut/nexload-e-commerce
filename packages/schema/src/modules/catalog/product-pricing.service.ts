export type PricingSource = "base" | "sale" | "tier";

export type VariantPricingTier = {
  discountBasisPoints: number
  minimumQuantity: number
};

/** A sale price and its window. The window includes `startsAt` and excludes `endsAt`. */
export type VariantSale = {
  endsAt: string
  price: number
  startsAt: string
};

/** The sale fields of a variant, as they are stored. */
export type VariantSaleFields = {
  saleFrom?: string | null
  salePrice?: number | null
  saleUntil?: string | null
};

export type ProductPricingItem = {
  baseUnitPrice: number
  pricingTiers: VariantPricingTier[]
  quantity: number
  sale: VariantSale | null
  variantId: number
};

export type ProductPricingLineQuote = ProductPricingItem & {
  /** The tier that made the unit price; null when the sale or the normal price made it. */
  appliedTier: VariantPricingTier | null
  effectiveUnitPrice: number
  lineTotal: number
  /** The first tier above the quantity that costs less than the unit price of now. */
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
    | "INVALID_SALE"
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
    .findLast((tier) => tier.minimumQuantity <= quantity) ?? null;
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

function findNextTier (
  { baseUnitPrice, pricingTiers, quantity, }: ProductPricingItem,
  unitPrice: number
): VariantPricingTier | null {
  return sortTiers(pricingTiers).find((tier) => (
    tier.minimumQuantity > quantity
    && discountedUnitPrice(
      baseUnitPrice, tier
    ) < unitPrice
  )) ?? null;
}

/** The sale of a variant, or null unless all three fields are filled. */
export function toVariantSale ({ saleFrom, salePrice, saleUntil, }: VariantSaleFields): VariantSale | null {
  if (typeof salePrice !== "number" || !saleFrom || !saleUntil) return null;

  return { endsAt: saleUntil, price: salePrice, startsAt: saleFrom, };
}

export function activeSale (
  sale: VariantSale | null, now: Date
): VariantSale | null {
  if (sale === null) return null;
  const time = now.getTime();

  return Date.parse(sale.startsAt) <= time && time < Date.parse(sale.endsAt) ? sale : null;
}

/**
 * The percent that a card and a product page show for a sale. It is rounded down, so the shop never promises more than
 * it gives; null when less than one percent is left, or when the sale price is not lower.
 */
export function saleDiscountPercent (
  price: number, salePrice: number
): number | null {
  if (salePrice >= price) return null;
  const percent = Number(BigInt(price - salePrice) * 100n / BigInt(price));

  return percent === 0 ? null : percent;
}

/** Throws unless the variant has no sale at all, or a whole one: below the normal price, in a window that ends after its start. */
export function validateVariantSale (input: VariantSaleFields & { price: number }): void {
  const values = [input.salePrice, input.saleFrom, input.saleUntil];

  if (values.every((value) => value === null || value === undefined || value === "")) return;
  const sale = toVariantSale(input);

  if (sale === null) {
    throw new PricingConfigurationError(
      "INVALID_SALE", "A sale needs its price, its start and its end."
    );
  }
  assertMoney(
    sale.price, "Sale price"
  );
  if (sale.price >= input.price) {
    throw new PricingConfigurationError(
      "INVALID_SALE", "The sale price must be lower than the price."
    );
  }
  // Written so that a date that cannot be read is refused too.
  if (!(Date.parse(sale.startsAt) < Date.parse(sale.endsAt))) {
    throw new PricingConfigurationError(
      "INVALID_SALE", "A sale must end after it starts."
    );
  }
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

/** The unit price and what made it: the lower of the active sale and the tier price. They never combine. */
function resolveUnitPrice (
  { baseUnitPrice, pricingTiers, quantity, sale, }: ProductPricingItem,
  now: Date
): Pick<ProductPricingLineQuote, "appliedTier" | "effectiveUnitPrice" | "pricingSource"> {
  const appliedTier = findSelectedTier(
    pricingTiers, quantity
  );
  const tierUnitPrice = appliedTier === null
    ? baseUnitPrice
    : discountedUnitPrice(
      baseUnitPrice, appliedTier
    );
  const salePrice = activeSale(
    sale, now
  )?.price ?? null;

  if (salePrice !== null && salePrice < baseUnitPrice && salePrice <= tierUnitPrice) {
    return { appliedTier: null, effectiveUnitPrice: salePrice, pricingSource: "sale", };
  }

  return {
    appliedTier,
    effectiveUnitPrice: tierUnitPrice,
    pricingSource: appliedTier === null ? "base" : "tier",
  };
}

/** The only place that decides what a unit costs at a moment. */
export function quoteVariantPricing (
  productItems: ProductPricingItem[], now: Date
): ProductPricingQuote {
  let subtotal = 0;
  const lineQuotes = productItems.map((item): ProductPricingLineQuote => {
    assertQuantity(item.quantity);
    assertMoney(
      item.baseUnitPrice, "Base unit price"
    );
    if (item.sale !== null) {
      assertMoney(
        item.sale.price, "Sale price"
      );
    }
    validateVariantPricingTiers(item.pricingTiers);
    const unitPrice = resolveUnitPrice(
      item, now
    );
    const lineTotal = unitPrice.effectiveUnitPrice * item.quantity;
    assertMoney(
      lineTotal, "Line total"
    );
    subtotal += lineTotal;
    assertMoney(
      subtotal, "Subtotal"
    );

    return {
      ...item,
      ...unitPrice,
      lineTotal,
      nextTier: findNextTier(
        item, unitPrice.effectiveUnitPrice
      ),
      savingsPerUnit: item.baseUnitPrice - unitPrice.effectiveUnitPrice,
    };
  });

  return { lineQuotes, subtotal, };
}
