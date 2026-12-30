/**
 * Every filtered, sorted or searched listing. `/shop` and `/shop/c/<slug>` themselves take no query: their pages are stored
 * complete. A product cannot take this address (`_reserved-slug.before-validate.ts` in the CMS).
 */
export const catalogResultsPath = "/shop/results";

/** The address of the products that one search, brand or tag gives. */
export function catalogResultsHref(filter: { brand: string } | { q: string } | { tag: string }): string {
  return `${catalogResultsPath}?${new URLSearchParams(filter).toString()}`;
}
