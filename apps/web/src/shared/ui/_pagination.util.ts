/** A page number, or `null` where the window skips one or more pages. */
export type PageWindowItem = number | null;

/**
 * The pages a pagination shows: the first, the last, the current page and its
 * two neighbours, in order, with a `null` gap marker between non-adjacent pages.
 */
export function pageWindow(currentPage: number, totalPages: number): PageWindowItem[] {
  const pages = [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);

  return pages.flatMap((page, index) => {
    const previous = pages[index - 1];

    return previous !== undefined && page - previous > 1 ? [null, page] : [page];
  });
}

type PageLinkClickEvent = {
  altKey: boolean;
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
};

/**
 * What a click on a pagination link does: `block` (disabled), `navigate`
 * (a plain primary click handed to `onNavigate`) or `native` (the browser
 * follows the href, so a modified click can still open a new tab).
 */
export function pageLinkClick(
  event: PageLinkClickEvent,
  { hasNavigate, isDisabled }: { hasNavigate: boolean; isDisabled: boolean },
): "block" | "native" | "navigate" {
  if (isDisabled) return "block";
  const isModified = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

  return hasNavigate && !isModified ? "navigate" : "native";
}
