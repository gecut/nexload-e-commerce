import type { CollectionSlug } from "payload";

/** Field, operator and value, as in `{ status: { equals: "paid" } }`. A key may be a path such as `product.status`. */
export type ListFilter = Record<string, Record<string, boolean | number | string>>;

/**
 * The address of a list in the panel. This short form of `where` keeps the filter panel closed. A `sort` or a `limit`
 * is not offered on purpose: Payload would save it as the person's own preference.
 */
export function listUrl(collection: CollectionSlug, filter: ListFilter = {}, search = ""): string {
  const conditions = Object.entries(filter).flatMap(([field, operators]) => (
    Object.entries(operators).map(([operator, value]) => (
      `where[${field}][${operator}]=${encodeURIComponent(value)}`
    ))
  ));
  const query = [...conditions, ...(search ? [`search=${encodeURIComponent(search)}`] : [])].join("&");

  return `/admin/collections/${collection}${query ? `?${query}` : ""}`;
}
