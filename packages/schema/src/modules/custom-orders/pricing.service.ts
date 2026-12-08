import { computeVat, type TaxPolicy, type VatResult } from "../checkout/index";

export type QuantityTier = { minimumQuantity: number; discountBasisPoints: number };

export type CustomOrderPricingConfig = {
  quantityTiers: QuantityTier[];
  fullBoltDiscountBasisPoints: number;
  depositRateBasisPoints: number;
  tax: TaxPolicy;
};

export type CustomOrderPricingInput = {
  model: { consumptionCm: number; laborPrice: number; minimumOrderQuantity: number };
  fabric: { boltLengthCm: number; boltPrice: number };
  placementUnitPrices: number[];
  colors: { colorCode: string; quantity: number }[];
  config: CustomOrderPricingConfig;
};

export type ColorLineQuote = {
  colorCode: string;
  quantity: number;
  fullBolts: boolean;
  lineTotal: number;
  nextFullBolt: { additionalQuantity: number; projectedUnitPrice: number } | null;
};

export type CustomOrderQuote =
  | { kind: "below-minimum"; minimumOrderQuantity: number; totalQuantity: number }
  | {
    kind: "quote";
    capacity: number;
    totalQuantity: number;
    appliedTier: QuantityTier | null;
    nextTier: QuantityTier | null;
    lines: ColorLineQuote[];
    goodsTotal: number;
    taxAmount: number;
    taxAddedToTotal: number;
    taxSnapshot: VatResult["snapshot"];
    orderTotal: number;
    depositAmount: number;
  };

export type CustomOrderPricingErrorCode =
  | "INVALID_CAPACITY"
  | "INVALID_MONEY"
  | "INVALID_QUANTITY"
  | "INVALID_RATE"
  | "INVALID_TIER"
  | "UNSAFE_INTEGER";

export class CustomOrderPricingError extends Error {
  readonly code: CustomOrderPricingErrorCode;

  constructor (code: CustomOrderPricingErrorCode, message: string) {
    super(message);
    this.name = "CustomOrderPricingError";
    this.code = code;
  }
}

const BASIS_POINTS = 10_000;
const BASIS_POINTS_BIGINT = 10_000n;

function assertNonNegativeMoney (value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new CustomOrderPricingError("INVALID_MONEY", `${label} must be a non-negative safe integer.`);
  }
}

function assertPositiveQuantity (value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new CustomOrderPricingError("INVALID_QUANTITY", `${label} must be a positive safe integer.`);
  }
}

function assertRate (value: number, min: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < min || value > BASIS_POINTS) {
    throw new CustomOrderPricingError("INVALID_RATE", `${label} must be an integer between ${min} and ${BASIS_POINTS}.`);
  }
}

function toSafeNumber (value: bigint, label: string): number {
  if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new CustomOrderPricingError("UNSAFE_INTEGER", `${label} exceeds the safe integer range.`);
  }

  return Number(value);
}

function roundHalfUpBigInt (numerator: bigint, denominator: bigint): bigint {
  return (2n * numerator + denominator) / (2n * denominator);
}

function ceilDivBigInt (numerator: bigint, denominator: bigint): bigint {
  return numerator === 0n ? 0n : (numerator + denominator - 1n) / denominator;
}

function findAppliedTier (tiers: QuantityTier[], totalQuantity: number): QuantityTier | null {
  return tiers.findLast((tier) => tier.minimumQuantity <= totalQuantity) ?? null;
}

function findNextTier (tiers: QuantityTier[], totalQuantity: number): QuantityTier | null {
  return tiers.find((tier) => tier.minimumQuantity > totalQuantity) ?? null;
}

function computeLineTotalBigInt (params: {
  quantity: number;
  baseNumerator: bigint;
  boltLengthCm: number;
  tierBasisPoints: number;
  boltDiscountBasisPoints: number;
}): bigint {
  const numerator = BigInt(params.quantity)
    * params.baseNumerator
    * BigInt(BASIS_POINTS - params.tierBasisPoints)
    * BigInt(BASIS_POINTS - params.boltDiscountBasisPoints);
  const denominator = BigInt(params.boltLengthCm) * BASIS_POINTS_BIGINT * BASIS_POINTS_BIGINT;

  return roundHalfUpBigInt(numerator, denominator);
}

export function validateCustomOrderPricingConfig (config: CustomOrderPricingConfig): void {
  let previousMinimumQuantity = 0;

  for (const tier of config.quantityTiers) {
    if (!Number.isSafeInteger(tier.minimumQuantity) || tier.minimumQuantity < 1) {
      throw new CustomOrderPricingError("INVALID_TIER", "Tier minimumQuantity must be a positive safe integer.");
    }
    if (!Number.isSafeInteger(tier.discountBasisPoints) || tier.discountBasisPoints < 1 || tier.discountBasisPoints > BASIS_POINTS) {
      throw new CustomOrderPricingError("INVALID_TIER", "Tier discountBasisPoints must be between 1 and 10,000.");
    }
    if (tier.minimumQuantity <= previousMinimumQuantity) {
      throw new CustomOrderPricingError("INVALID_TIER", "Tier minimumQuantity values must be strictly increasing.");
    }
    previousMinimumQuantity = tier.minimumQuantity;
  }

  assertRate(config.fullBoltDiscountBasisPoints, 0, "fullBoltDiscountBasisPoints");
  assertRate(config.depositRateBasisPoints, 1, "depositRateBasisPoints");
  assertRate(config.tax.rateBasisPoints, 0, "tax.rateBasisPoints");
}

export function boltCapacity (boltLengthCm: number, consumptionCm: number): number {
  if (!Number.isSafeInteger(boltLengthCm) || boltLengthCm < 1 || !Number.isSafeInteger(consumptionCm) || consumptionCm < 1) {
    throw new CustomOrderPricingError("INVALID_CAPACITY", "boltLengthCm and consumptionCm must be positive safe integers.");
  }

  const capacity = Math.floor(boltLengthCm / consumptionCm);

  if (capacity < 1) {
    throw new CustomOrderPricingError("INVALID_CAPACITY", "Bolt length is smaller than unit consumption.");
  }

  return capacity;
}

export function quoteCustomOrder (input: CustomOrderPricingInput): CustomOrderQuote {
  validateCustomOrderPricingConfig(input.config);
  const capacity = boltCapacity(input.fabric.boltLengthCm, input.model.consumptionCm);

  assertNonNegativeMoney(input.model.laborPrice, "laborPrice");
  assertPositiveQuantity(input.model.minimumOrderQuantity, "minimumOrderQuantity");
  assertNonNegativeMoney(input.fabric.boltPrice, "boltPrice");

  let placementSum = 0n;

  for (const price of input.placementUnitPrices) {
    assertNonNegativeMoney(price, "placementUnitPrice");
    placementSum += BigInt(price);
  }

  let totalQuantity = 0;

  for (const color of input.colors) {
    assertPositiveQuantity(color.quantity, "color quantity");
    totalQuantity += color.quantity;
    if (!Number.isSafeInteger(totalQuantity)) {
      throw new CustomOrderPricingError("UNSAFE_INTEGER", "totalQuantity exceeds the safe integer range.");
    }
  }

  if (totalQuantity < input.model.minimumOrderQuantity) {
    return {
      kind: "below-minimum",
      minimumOrderQuantity: input.model.minimumOrderQuantity,
      totalQuantity,
    };
  }

  const appliedTier = findAppliedTier(input.config.quantityTiers, totalQuantity);
  const nextTier = findNextTier(input.config.quantityTiers, totalQuantity);
  const tierBasisPoints = appliedTier?.discountBasisPoints ?? 0;
  const baseNumerator = BigInt(input.fabric.boltPrice) * BigInt(input.model.consumptionCm)
    + BigInt(input.fabric.boltLengthCm) * (BigInt(input.model.laborPrice) + placementSum);

  let goodsTotalBigInt = 0n;
  const lines: ColorLineQuote[] = input.colors.map((color) => {
    const remainder = color.quantity % capacity;
    const fullBolts = remainder === 0;
    const lineTotalBigInt = computeLineTotalBigInt({
      baseNumerator,
      boltDiscountBasisPoints: fullBolts ? input.config.fullBoltDiscountBasisPoints : 0,
      boltLengthCm: input.fabric.boltLengthCm,
      quantity: color.quantity,
      tierBasisPoints,
    });
    goodsTotalBigInt += lineTotalBigInt;

    let nextFullBolt: ColorLineQuote["nextFullBolt"] = null;

    if (!fullBolts) {
      const additionalQuantity = capacity - remainder;
      const projectedQuantity = color.quantity + additionalQuantity;
      const projectedTier = findAppliedTier(input.config.quantityTiers, totalQuantity + additionalQuantity);
      const projectedTotal = computeLineTotalBigInt({
        baseNumerator,
        boltDiscountBasisPoints: input.config.fullBoltDiscountBasisPoints,
        boltLengthCm: input.fabric.boltLengthCm,
        quantity: projectedQuantity,
        tierBasisPoints: projectedTier?.discountBasisPoints ?? 0,
      });

      nextFullBolt = {
        additionalQuantity,
        projectedUnitPrice: toSafeNumber(roundHalfUpBigInt(projectedTotal, BigInt(projectedQuantity)), "projectedUnitPrice"),
      };
    }

    return {
      colorCode: color.colorCode,
      fullBolts,
      lineTotal: toSafeNumber(lineTotalBigInt, "lineTotal"),
      nextFullBolt,
      quantity: color.quantity,
    };
  });

  const goodsTotal = toSafeNumber(goodsTotalBigInt, "goodsTotal");
  const vat = computeVat({ taxableAmount: goodsTotal, tax: input.config.tax });
  const orderTotal = goodsTotal + vat.addedToTotal;

  if (!Number.isSafeInteger(orderTotal)) {
    throw new CustomOrderPricingError("UNSAFE_INTEGER", "orderTotal exceeds the safe integer range.");
  }

  const depositAmount = toSafeNumber(
    ceilDivBigInt(BigInt(orderTotal) * BigInt(input.config.depositRateBasisPoints), BASIS_POINTS_BIGINT),
    "depositAmount",
  );

  return {
    appliedTier,
    capacity,
    depositAmount,
    goodsTotal,
    kind: "quote",
    lines,
    nextTier,
    orderTotal,
    taxAddedToTotal: vat.addedToTotal,
    taxAmount: vat.taxAmount,
    taxSnapshot: vat.snapshot,
    totalQuantity,
  };
}

export function computeBalance (input: {
  orderTotal: number;
  adjustmentTotal: number;
  prepaidShipping: number;
  depositPaid: number;
}): number {
  assertNonNegativeMoney(input.orderTotal, "orderTotal");
  assertNonNegativeMoney(input.prepaidShipping, "prepaidShipping");
  assertNonNegativeMoney(input.depositPaid, "depositPaid");

  if (!Number.isSafeInteger(input.adjustmentTotal)) {
    throw new CustomOrderPricingError("UNSAFE_INTEGER", "adjustmentTotal must be a safe integer.");
  }

  const balance = input.orderTotal + input.adjustmentTotal + input.prepaidShipping - input.depositPaid;

  if (!Number.isSafeInteger(balance)) {
    throw new CustomOrderPricingError("UNSAFE_INTEGER", "balance exceeds the safe integer range.");
  }

  return balance;
}

export function fabricNeed (input: {
  quantity: number;
  consumptionCm: number;
  boltLengthCm: number;
}): { totalCm: number; fullBolts: number; extraCm: number } {
  assertPositiveQuantity(input.quantity, "quantity");

  if (!Number.isSafeInteger(input.consumptionCm) || input.consumptionCm < 1
    || !Number.isSafeInteger(input.boltLengthCm) || input.boltLengthCm < 1) {
    throw new CustomOrderPricingError("INVALID_CAPACITY", "consumptionCm and boltLengthCm must be positive safe integers.");
  }

  const totalCm = input.quantity * input.consumptionCm;

  if (!Number.isSafeInteger(totalCm)) {
    throw new CustomOrderPricingError("UNSAFE_INTEGER", "totalCm exceeds the safe integer range.");
  }

  return {
    extraCm: totalCm % input.boltLengthCm,
    fullBolts: Math.floor(totalCm / input.boltLengthCm),
    totalCm,
  };
}
