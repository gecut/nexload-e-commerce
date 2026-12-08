import type { Where } from "payload";

import { toSearchQuery } from "@nexload-sdk/persian/text";

const MAX_TOKENS = 8;

// toSearchQuery normalizes exactly like the stored searchKey. Payload's `contains` wraps the value in
// `%…%` and does not escape LIKE wildcards, so the SDK escapes `%`, `_` and `\` here, once.
export function searchFilters(query: string | undefined): Where[] {
  const tokens = toSearchQuery(query, { maxTokens: MAX_TOKENS, }).split(" ").filter(Boolean);

  return tokens.map((token) => ({ searchKey: { contains: token, }, }));
}
