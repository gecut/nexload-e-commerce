import { match, P } from "ts-pattern";

/**
 * Pages of one visitor and filtered views. Only their frame is stored, and the frame of a new image was built without the
 * CMS, so its menu and footer are neutral until somebody asks for the page once.
 */
const frameAddresses = [
  "/shop/results", "/blogs/results", "/cart", "/checkout", "/payment/result",
  "/profile", "/profile/orders", "/profile/orders/0", "/profile/addresses", "/profile/wish-list", "/profile/notifications",
];

/** Public pages that the sitemap leaves out. */
const legalAddresses = ["/privacy", "/returns", "/terms"];

const productLimit = 150;
const articleLimit = 30;

/** The addresses of the shop out of its sitemap, the most visited first. A large shop warms its newest products only. */
export function firstAddresses(sitemap: string): string[] {
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(([, url = ""]) => new URL(url).pathname);
  const products = listed.filter((address) => /^\/shop\/[^/]+$/u.test(address));
  const articles = listed.filter((address) => /^\/blogs\/[^/]+$/u.test(address));
  const later = new Set([...products, ...articles]);

  return [
    ...listed.filter((address) => !later.has(address)),
    ...frameAddresses,
    ...legalAddresses,
    ...products.slice(0, productLimit),
    ...articles.slice(0, articleLimit),
  ];
}

const slugAddress = (slug: string, place: string) => `${place}/${encodeURIComponent(slug)}`;
const nameIn = (tag: string) => tag.slice(tag.indexOf(":") + 1);

export type KnownPages = {
  /** The stored listings that show this product, or all of them. */
  knownListings: (productId?: string) => string[];
  productSlugOf: (productId: string) => string | undefined;
};

/**
 * The pages that a cleared tag changed and that many visitors open. The lists behind a filter are renewed by their next
 * visitor, who still gets the old version once.
 */
export function changedAddresses(tags: readonly string[], known: KnownPages): string[] {
  const addresses = tags.flatMap((tag) => match(tag)
    .with(P.string.startsWith("product:"), () => [slugAddress(nameIn(tag), "/shop")])
    .with(P.string.startsWith("product-id:"), () => {
      const slug = known.productSlugOf(nameIn(tag));

      return slug ? [slugAddress(slug, "/shop")] : [];
    })
    .with(P.string.startsWith("product-card:"), () => ["/", ...known.knownListings(nameIn(tag))])
    .with(P.string.startsWith("article:"), () => [slugAddress(nameIn(tag), "/blogs")])
    .with(P.string.startsWith("page:"), () => [slugAddress(nameIn(tag), "")])
    .with(P.union("storefront", "products", "categories", "brands", "tags"), () => ["/", "/shop", ...known.knownListings()])
    .with(P.union("articles", "article-categories"), () => ["/", "/blogs"])
    .with(P.union("faqs", "global:home-page"), () => ["/"])
    .with(P.union("navigation", "contact-channels", "store-settings"), () => ["/", "/shop", "/blogs"])
    .with("global:legal-pages", () => ["/", "/shop", ...legalAddresses])
    // Open input: a tag that no often visited page carries.
    .otherwise(() => []));

  return [...new Set(addresses)];
}
