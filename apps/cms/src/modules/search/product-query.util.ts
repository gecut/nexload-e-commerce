import { match } from "ts-pattern";

import { toSearchIndexText } from "@nexload-sdk/persian/text";

import type { ProductSearchRequest } from "./product-index.types";

/** The parsed `listStorefrontProducts` input fields the index request reads. */
export type ListStorefrontProductsInput = {
  brands: string[];
  category?: string | undefined;
  inStock: boolean;
  maximumPrice?: number | undefined;
  minimumPrice?: number | undefined;
  onSale: boolean;
  page: number;
  pageSize: number;
  query?: string | undefined;
  sort: "best-selling" | "newest" | "price-asc" | "price-desc";
  tags: string[];
};

const MAX_TOKENS = 8;

/** Wraps `value` in double quotes for a Meilisearch filter, escaping `\` and `"`. */
export function quoteFilterValue(value: string): string {
  return `"${value.replaceAll("\\", "\\\\").replaceAll("\"", "\\\"")}"`;
}

function priceFilter(minimum: number | undefined, maximum: number | undefined): string[] {
  if (minimum != null && maximum != null) return [`prices ${minimum} TO ${maximum}`];
  if (minimum != null) return [`prices >= ${minimum}`];
  if (maximum != null) return [`prices <= ${maximum}`];

  return [];
}

/**
 * The index request for a storefront listing, or `null` when the query is empty
 * after normalization (the Postgres path serves those). "newest" sorts by
 * relevance first, so it sends no sort: the ranking rules end in `createdAt:desc`.
 */
export function toProductSearchRequest(input: ListStorefrontProductsInput): ProductSearchRequest | null {
  const tokens = toSearchIndexText(input.query ?? "").split(" ")
    .filter(Boolean)
    .slice(0, MAX_TOKENS);

  if (tokens.length === 0) return null;

  return {
    filter: [
      ...(input.category ? [`categorySlugs = ${quoteFilterValue(input.category)}`] : []),
      ...(input.brands.length > 0 ? [`brandSlug IN [${input.brands.map(quoteFilterValue).join(", ")}]`] : []),
      ...input.tags.map((tag) => `tagSlugs = ${quoteFilterValue(tag)}`),
      ...priceFilter(input.minimumPrice, input.maximumPrice),
      ...(input.inStock ? ["inStock = true"] : []),
      ...(input.onSale ? ["onSale = true"] : [])
    ],
    page: input.page,
    pageSize: input.pageSize,
    sort: match(input.sort)
      .with("newest", () => [])
      .with("best-selling", () => ["salesScore:desc", "createdAt:desc"])
      .with("price-asc", () => ["minPrice:asc"])
      .with("price-desc", () => ["minPrice:desc"])
      .exhaustive(),
    text: tokens.join(" "),
  };
}
