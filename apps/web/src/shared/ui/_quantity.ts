import { parseNumber } from "@nexload-sdk/persian/digits";

/** Clamps a quantity to `[min, max]`; a `null` maximum leaves the top open. */
export function clampQuantity(
  value: number,
  min: number,
  max: number | null,
): number {
  return Math.min(Math.max(value, min), max ?? Number.POSITIVE_INFINITY);
}

/**
 * Reads typed quantity text in Latin, Persian or Arabic-Indic digits.
 * Returns `null` unless the text is a non-negative whole number; `parseNumber`
 * alone accepts fractions and negative values.
 */
export function parseQuantityInput(text: string): number | null {
  const parsed = parseNumber(text);

  if (parsed === null || !Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}
