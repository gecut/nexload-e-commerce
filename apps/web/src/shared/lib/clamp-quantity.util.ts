/** Clamps a quantity to `[min, max]`; a `null` maximum leaves the top open. */
export function clampQuantity(
  value: number,
  min: number,
  max: number | null,
): number {
  return Math.min(Math.max(value, min), max ?? Number.POSITIVE_INFINITY);
}
