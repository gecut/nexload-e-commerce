/**
 * Where focus goes after a page change: the new list, the page heading of an
 * empty page, or the message of a page that failed. `none` while it loads.
 */
export type PagedListFocusTarget = "heading" | "list" | "none" | "status";

export function pagedListFocusTarget({
  message,
  result,
}: {
  message: string | null;
  result: { items: readonly unknown[] } | null;
}): PagedListFocusTarget {
  if (result) return result.items.length > 0 ? "list" : "heading";

  return message ? "status" : "none";
}
