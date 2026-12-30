import "server-only";

/**
 * The slugs of the products that this server has read, by id. A change of a price or of the stock names the product only by
 * its id, and the storefront renews the page of that product by its address. Next.js may load a module more than once, so
 * the map hangs on the process. It is empty after a start and full after the warm-up.
 */
const holder = globalThis as typeof globalThis & { __webProductSlugs?: Map<string, string> };
const limit = 20_000;

function slugs(): Map<string, string> {
  holder.__webProductSlugs ??= new Map();

  return holder.__webProductSlugs;
}

export function rememberProductAddress(product: { id: number | string; slug: string }): void {
  const known = slugs();

  if (known.size < limit || known.has(String(product.id))) known.set(String(product.id), product.slug);
}

export function productSlugOf(id: string): string | undefined {
  return slugs().get(id);
}
