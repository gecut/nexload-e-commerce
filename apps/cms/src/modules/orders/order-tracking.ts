/**
 * Fills the carrier link template; every «{code}» becomes the encoded tracking code.
 * No CMS caller yet: the storefront tracking link consumes it (P09-T6J, P16).
 */
export function trackingUrl(template: string | null, code: string | null): string | null {
  if (template === null || code === null) return null;

  return template.replaceAll("{code}", encodeURIComponent(code));
}
