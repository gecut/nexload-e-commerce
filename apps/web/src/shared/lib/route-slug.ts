// A route segment arrives percent-encoded; a malformed `%` keeps the raw segment instead of throwing.
export function safeDecodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug).trim();
  } catch {
    return slug.trim();
  }
}
