import { type SQL, sql } from "@payloadcms/db-postgres/drizzle";

/**
 * The active variants with what one piece costs at `now`: `product_id`, `unit_price`, `on_sale` (the sale makes that
 * price) and `in_stock`. Filters, sorts and price ranges need the price inside the database, so this is
 * `quoteVariantPricing` for one piece in SQL. The integration test holds the two together; change them together.
 */
export function variantOffers(now: Date): SQL {
  const time = sql`${now.toISOString()}::timestamptz`;

  return sql`
    SELECT
      variant.product_id,
      variant.stock_quantity > 0 AS in_stock,
      sale.wins AS on_sale,
      CASE WHEN sale.wins THEN variant.sale_price ELSE normal.unit_price END AS unit_price
    FROM product_variants AS variant
    -- Quantities start at 1 and differ, so a variant has no more than one tier for one piece.
    LEFT JOIN product_variants_pricing_tiers AS tier ON tier._parent_id = variant.id AND tier.minimum_quantity = 1
    CROSS JOIN LATERAL (
      SELECT coalesce(div(variant.price * (10000 - tier.discount_basis_points), 10000), variant.price) AS unit_price
    ) AS normal
    CROSS JOIN LATERAL (
      SELECT coalesce(
        variant.sale_from <= ${time} AND ${time} < variant.sale_until
          AND variant.sale_price < variant.price AND variant.sale_price <= normal.unit_price,
        false
      ) AS wins
    ) AS sale
    WHERE variant.active
  `;
}
