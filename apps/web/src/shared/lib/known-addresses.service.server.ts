import "server-only";

type KnownAddresses = {
  /** The products on each stored listing, by the address of the listing. */
  listings: Map<string, ReadonlySet<string>>;
  slugs: Map<string, string>;
};

/**
 * What this server has read, so that it can renew the pages of a change: a message names a product by its id, for example
 * after a new price, and no list at all. Next.js may load a module more than once, so it hangs on the process. It is empty
 * after a start and full after the warm-up.
 */
const holder = globalThis as typeof globalThis & { __webKnownAddresses?: KnownAddresses };
const productLimit = 20_000;
const listingLimit = 500;

function known(): KnownAddresses {
  holder.__webKnownAddresses ??= { listings: new Map(), slugs: new Map() };

  return holder.__webKnownAddresses;
}

function remember<Value>(map: Map<string, Value>, key: string, value: Value, limit: number): void {
  if (map.size < limit || map.has(key)) map.set(key, value);
}

export function rememberProductAddress(product: { id: number | string; slug: string }): void {
  remember(known().slugs, String(product.id), product.slug, productLimit);
}

export function rememberListing(address: string, products: ReadonlyArray<{ id: number | string }>): void {
  remember(known().listings, address, new Set(products.map(({ id }) => String(id))), listingLimit);
}

export function productSlugOf(id: string): string | undefined {
  return known().slugs.get(id);
}

/** The stored listings that show this product, or all of them. */
export function knownListings(productId?: string): string[] {
  return [...known().listings].filter(([, ids]) => productId === undefined || ids.has(productId)).map(([address]) => address);
}
