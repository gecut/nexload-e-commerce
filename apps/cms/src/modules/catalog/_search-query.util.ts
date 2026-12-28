import { toSearchQuery } from "@nexload-sdk/persian/text";

const MAX_TOKENS = 8;

/**
 * One LIKE pattern per word of the query, for the stored searchKey; toSearchQuery normalizes exactly like it.
 * The SDK escapes `%`, `_` and `\` here, once.
 */
export function searchKeyPatterns(query: string | undefined): string[] {
  const tokens = toSearchQuery(query, { maxTokens: MAX_TOKENS, }).split(" ").filter(Boolean);

  return tokens.map((token) => `%${token}%`);
}
