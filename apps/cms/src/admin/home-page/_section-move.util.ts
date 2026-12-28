import { toPersianDigits } from "@nexload-sdk/persian/digits";

/** What a screen reader says after a move. `to` is the new index in the list, which does not hold the first section. */
export function moveMessage({ label, rowCount, to }: { label: string; rowCount: number; to: number }): string {
  return toPersianDigits(`«${label}» حالا بخش ${to + 2} از ${rowCount + 1} است.`);
}
