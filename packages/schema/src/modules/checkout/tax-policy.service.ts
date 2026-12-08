export type TaxPolicy = {
  enabled: boolean;
  rateBasisPoints: number;
  pricesIncludeTax: boolean;
};

export type VatResult = {
  addedToTotal: number;
  taxAmount: number;
  snapshot: { pricesIncludeTax: boolean; rateBasisPoints: number; } | null;
};

const BASIS_POINTS = 10_000;

/** Integer division rounded half up, for non-negative operands. */
function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((numerator * 2 + denominator) / (denominator * 2));
}

export function computeVat({ taxableAmount, tax, }: { taxableAmount: number; tax: TaxPolicy; }): VatResult {
  if (!tax.enabled || tax.rateBasisPoints === 0) return { addedToTotal: 0, snapshot: null, taxAmount: 0, };

  const numerator = taxableAmount * tax.rateBasisPoints;

  if (!Number.isSafeInteger(numerator * 2)) throw new Error("TAX_INPUT_UNSAFE");

  const snapshot = { pricesIncludeTax: tax.pricesIncludeTax, rateBasisPoints: tax.rateBasisPoints, };

  if (tax.pricesIncludeTax) {
    return { addedToTotal: 0, snapshot, taxAmount: roundHalfUp(numerator, BASIS_POINTS + tax.rateBasisPoints), };
  }

  const taxAmount = roundHalfUp(numerator, BASIS_POINTS);

  return { addedToTotal: taxAmount, snapshot, taxAmount, };
}
