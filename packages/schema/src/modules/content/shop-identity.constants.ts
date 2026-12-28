/**
 * Who the shop is: the one place that a new shop changes for its name, its words and its two colours.
 *
 * The storefront, the panel, the structured data, the app icons (`pnpm brand:build`) and the first settings of the
 * CMS read it. The colours stand once more in the two stylesheets, because CSS cannot import this file;
 * `pnpm brand:check` holds them together. The whole way to a new shop: docs/operations/NEW-SHOP.md.
 */
export const shopIdentity = {
  name: "فروشگاه نمونه",
  /** What the shop is, after its name in the title of the home page. */
  tagline: "خرید اینترنتی",
  /** One sentence for search engines, link previews and the footer. */
  description: "خرید آنلاین با موجودی واقعی، قیمت روشن و پیگیری سفارش تا تحویل.",
  /** The first letters of every order number; staff can change them later in the panel. */
  orderNumberPrefix: "NX",
  colors: {
    /** Buttons, links, the home hero, the rail of the panel and the browser bar: `--brand` and `--accent`. */
    brand: "#001b65",
    /** Sales, waiting work and the logo: `--event`. */
    event: "#f46622",
  },
} as const;
