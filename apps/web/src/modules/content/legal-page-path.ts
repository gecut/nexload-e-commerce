import type { LegalPageKey } from "./content-types";

// The one place a legal page key becomes a storefront path.
export function legalPagePath<TKey extends LegalPageKey>(key: TKey): `/${TKey}` {
  return `/${key}`;
}
