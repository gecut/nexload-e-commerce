/**
 * Fills the carrier link template; every «{code}» becomes the encoded tracking code.
 * Used by the order projection to build the tracking link of an order.
 */
export function trackingUrl(template: string | null, code: string | null): string | null {
  if (template === null || code === null) return null;

  return template.replaceAll("{code}", encodeURIComponent(code));
}
