/** One logo cell and the gap after it: 11rem + 1.25rem. */
const cellWidthPx = 196;
/** Wider than any screen we serve, so the end of the row never shows. */
const coveredWidthPx = 2880;
const secondsPerBrand = 4;

export type BrandRow = {
  /** Every row moves at one speed, so a long list takes longer for a round. */
  durationSeconds: number;
  /** One round leaves the screen while the others cover it. */
  repeat: number;
};

/** How often the list repeats, so a row of a few brands still covers a wide screen. */
export function brandRow(brandCount: number): BrandRow {
  return {
    durationSeconds: brandCount * secondsPerBrand,
    repeat: Math.ceil(coveredWidthPx / (brandCount * cellWidthPx)) + 1,
  };
}
