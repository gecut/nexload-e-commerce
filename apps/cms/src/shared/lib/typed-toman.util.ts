import { parseMoney } from "@nexload-sdk/persian/money";
import { stripInvisible } from "@nexload-sdk/persian/text";

/** A minus at the end: in a left-to-right box many people type it after a Persian amount. */
const TRAILING_MINUS = /^([^-−–].*?)\s*[-−–]$/u;

/** The typed amount in toman, or null for a text that is no whole amount other than zero. */
export function parseTypedToman(raw: string): number | null {
  const text = stripInvisible(raw).trim()
    .replace(TRAILING_MINUS, "-$1");

  return parseMoney(text, "IRT")?.amount || null;
}
