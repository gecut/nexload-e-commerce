/**
 * The cache tags that the CMS sends and the storefront puts on what it caches. One tag per reason why something on a page
 * can change, so that a change clears only the pages that show it. Who sends and who carries each tag:
 * `docs/architecture/STOREFRONT-PERFORMANCE.md`.
 *
 * Every tag must match the receiver pattern `/^[\p{L}\p{M}\p{N}_\-.:/]{1,256}$/u`.
 */
export const CACHE_TAGS = {
  /** On everything that comes from the CMS. Only for a change that touches the whole shop. */
  storefront: "storefront",

  /** The page of one product, by both of its names. */
  product: (slug: string,) => `product:${slug}`,
  productById: (id: number | string,) => `product-id:${id}`,
  /** The card of one product, on every list that shows it. */
  productCard: (id: number | string,) => `product-card:${id}`,
  /** Which products the lists hold and in which order: a product came, went, or moved to another category, brand or tag. */
  products: "products",
  /** The same for a list that is ordered or narrowed by price. */
  productPrices: "product-prices",
  /** The same for a list of products in stock: a product sold out or came back. */
  productStock: "product-stock",
  /** The same for the order of the best sellers. */
  productSales: "product-sales",
  reviews: (productId: number | string,) => `reviews:${productId}`,

  brands: "brands",
  categories: "categories",
  tags: "tags",

  articles: "articles",
  article: (slug: string,) => `article:${slug}`,
  articleCategories: "article-categories",
  page: (slug: string,) => `page:${slug}`,
  faqs: "faqs",

  contactChannels: "contact-channels",
  navigation: "navigation",
  smsSettings: "sms-settings",
  storeSettings: "store-settings",
  global: (slug: string,) => `global:${slug}`,
} as const;
