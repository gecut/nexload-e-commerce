/**
 * The one value that a route with a parameter names for `next build`. The build reaches no CMS and knows no real slug, but
 * Next.js stores pages of their own URL only for a route that exports `generateStaticParams` with at least one value.
 * Every reader by slug answers `null` for it without a call, so it ends as "not found".
 */
export const buildPlaceholderSlug = "__build__";

/** `generateStaticParams` of a route whose parameter is `slug`. */
export function buildPlaceholderParams(): { slug: string }[] {
  return [{ slug: buildPlaceholderSlug }];
}

/** The same for a route whose parameter is `page`. */
export function buildPlaceholderPageParams(): { page: string }[] {
  return [{ page: buildPlaceholderSlug }];
}

/** The same for a route with both. */
export function buildPlaceholderSlugPageParams(): { page: string; slug: string }[] {
  return [{ page: buildPlaceholderSlug, slug: buildPlaceholderSlug }];
}
