/**
 * Cache tags shared by the CMS invalidation rules and the web cache loaders.
 * Every produced tag must match the receiver pattern
 * `/^[\p{L}\p{M}\p{N}_\-.:/]{1,256}$/u`.
 */
export const CACHE_TAGS = {
  catalog: "catalog",
  products: "products",
  product: (slug: string,) => `product:${slug}`,
  productById: (id: number | string,) => `product-id:${id}`,
  brands: "brands",
  categories: "categories",
  category: (slug: string,) => `category:${slug}`,
  tags: "tags",
  content: "content",
  page: (slug: string,) => `page:${slug}`,
  articles: "articles",
  article: (slug: string,) => `article:${slug}`,
  faqs: "faqs",
  navigation: "navigation",
  contactChannels: "contact-channels",
  storeSettings: "store-settings",
  shippingMethods: "shipping-methods",
  customOrderCatalog: "custom-order-catalog",
  global: (slug: string,) => `global:${slug}`,
  reviews: (productId: number | string,) => `reviews:${productId}`,
} as const;
