/**
 * The price rule for the storefront: the browser changes a price at a sale boundary with the same function that the
 * server uses. The rule has no imports, so no Payload code enters a browser chunk.
 */
export {
  activeSale,
  type ProductPricingItem,
  type ProductPricingLineQuote,
  quoteVariantPricing,
  saleDiscountPercent,
  type VariantSale
} from "@repo/schema/catalog/product-pricing";
