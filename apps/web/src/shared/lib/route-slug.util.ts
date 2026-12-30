import { buildPlaceholderSlug } from "./build-placeholder.constants";

// A route segment arrives percent-encoded; a malformed `%` keeps the raw segment instead of throwing. Not trimmed: `/hat%20` is another address than `/hat`,
// and a stored page of its own if it found the same content.
export function safeDecodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

/**
 * Whether anything can have this slug. A slug with a space around it is asked for by mistake or by a scanner; the CMS would
 * trim it and find the thing, and each such address would become a stored page of its own.
 */
export function isPossibleSlug(slug: string): boolean {
  return slug !== "" && slug === slug.trim() && slug !== buildPlaceholderSlug;
}
