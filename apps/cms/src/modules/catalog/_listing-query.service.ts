import type { PayloadRequest } from "payload";

import { type SQL, sql } from "@payloadcms/db-postgres/drizzle";
import { match } from "ts-pattern";

import { readPostgres } from "@/shared/lib";
import { toSearchIndexText } from "@nexload-sdk/persian/text";

import type { CatalogHandlers } from "./product.types";

import { searchKeyPatterns } from "./_search-query.util";
import { variantOffers } from "./_variant-offers.service";

type ListingInput = Parameters<CatalogHandlers["listStorefrontProducts"]>[0]["input"];

function textList(values: readonly string[]): SQL {
  return sql.join(values.map((value) => sql`${value}`), sql`, `);
}

/** The normalized name of a brand, written like the `searchKey` of a product. */
type BrandKey = { id: number; key: string };

/** The names of all brands for a search by words. A brand stores no key of its own, and SQL cannot build one. */
async function readBrandKeys(req: PayloadRequest): Promise<BrandKey[]> {
  const brands = await readPostgres<{ id: number; title: string }>(req.payload, sql`SELECT id, title FROM brands`);

  return brands.map(({ id, title }) => ({ id, key: toSearchIndexText(title), }));
}

/** One condition per filter of the input. Only active categories are known to the shop. */
function conditions(input: ListingInput, patterns: string[], brandKeys: BrandKey[]): SQL[] {
  const tags = [...new Set(input.tags)];

  return [
    sql`product.status = 'published'`,
    // Each word is in the name of the product or in the name of its brand.
    ...patterns.map((pattern) => sql`(product.search_key ILIKE ${pattern} OR product.brand_id IN (
          SELECT brand.id
          FROM jsonb_to_recordset(${JSON.stringify(brandKeys)}::jsonb) AS brand(id int, key text)
          WHERE brand.key ILIKE ${pattern}
        ))`),
    // A parent category also lists the products filed only under its children.
    ...(input.category === undefined
      ? []
      : [sql`EXISTS (
          SELECT 1
          FROM product_categories AS link
          JOIN categories AS category ON category.id = link.category_id AND category.active
          LEFT JOIN categories AS parent ON parent.id = category.parent_id AND parent.active
          WHERE link.product_id = product.id AND ${input.category} IN (category.slug, parent.slug)
        )`]),
    ...(input.brands.length === 0
      ? []
      : [sql`product.brand_id IN (SELECT id FROM brands WHERE slug IN (${textList(input.brands)}))`]),
    // The product needs every tag; a tag that does not exist fits no product.
    ...(tags.length === 0
      ? []
      : [sql`(
          SELECT count(DISTINCT tag.id)
          FROM product_tags AS link
          JOIN tags AS tag ON tag.id = link.tag_id
          WHERE link.product_id = product.id AND tag.slug IN (${textList(tags)})
        ) = ${tags.length}::int`]),
    ...(input.inStock ? [sql`offer.in_stock`] : []),
    ...(input.onSale ? [sql`offer.on_sale`] : []),
    ...(input.minimumPrice === undefined && input.maximumPrice === undefined ? [] : [sql`offer.in_price_range`]),
  ];
}

/** Equal places go to the newest product. A product without a price comes last in both price orders. */
function listingOrder(sort: ListingInput["sort"]): SQL {
  const first = match(sort)
    .with("newest", () => [])
    .with("best-selling", () => [sql`sales_score DESC`])
    .with("price-asc", () => [sql`minimum_price ASC NULLS LAST`])
    .with("price-desc", () => [sql`minimum_price DESC NULLS LAST`])
    .exhaustive();

  return sql.join([...first, sql`created_at DESC`, sql`id DESC`], sql`, `);
}

/** Whether a filter or the order asks what the variants cost or whether there are any. */
function needsOffers(input: ListingInput): boolean {
  return input.inStock
    || input.onSale
    || input.minimumPrice !== undefined
    || input.maximumPrice !== undefined
    || input.sort === "price-asc"
    || input.sort === "price-desc";
}

/** What the variants of each product offer at `now`, as `offer`. */
function productOffers(input: ListingInput, now: Date): SQL {
  return sql`
    offer AS (
      SELECT
        product_id,
        min(unit_price) AS minimum_price,
        bool_or(in_stock) AS in_stock,
        bool_or(in_stock AND on_sale) AS on_sale,
        bool_or(unit_price >= ${input.minimumPrice ?? 0}::numeric
          AND unit_price <= coalesce(${input.maximumPrice ?? null}::numeric, unit_price)) AS in_price_range
      FROM (${variantOffers(now)}) AS variant_offer
      GROUP BY product_id
    )
  `;
}

/**
 * The products that fit, as `listed`, which the statement reads twice: for the number and for the page. Offers, words
 * and tags are worked out for every product of the shop, so those lists are built once. In every other list each read
 * stands alone, and the page comes straight from the index of its order.
 */
function listedProducts(input: ListingInput, fits: SQL, now: Date): SQL {
  if (needsOffers(input)) {
    return sql`
      ${productOffers(input, now)}, listed AS MATERIALIZED (
        SELECT product.id, product.created_at, product.sales_score, offer.minimum_price
        FROM products AS product
        LEFT JOIN offer ON offer.product_id = product.id
        WHERE ${fits}
      )
    `;
  }
  const isBuiltOnce = input.tags.length > 0 || input.query !== undefined;

  return sql`
    listed AS ${isBuiltOnce ? sql`MATERIALIZED` : sql`NOT MATERIALIZED`} (
      SELECT product.id, product.created_at, product.sales_score
      FROM products AS product
      WHERE ${fits}
    )
  `;
}

/**
 * The ids of one page of the shop list, in order, and the number of all products that fit; one statement. A search by
 * words reads the names of the brands before it.
 */
export async function findListedProducts(
  req: PayloadRequest,
  input: ListingInput,
  now: Date,
): Promise<{ ids: number[]; totalItems: number }> {
  const patterns = searchKeyPatterns(input.query);
  const brandKeys = patterns.length === 0 ? [] : await readBrandKeys(req);
  const [page] = await readPostgres<{ ids: number[]; totalItems: number }>(req.payload, sql`
    WITH ${listedProducts(input, sql.join(conditions(input, patterns, brandKeys), sql` AND `), now)}
    SELECT
      (SELECT count(*)::int FROM listed) AS "totalItems",
      ARRAY(
        SELECT id FROM listed ORDER BY ${listingOrder(input.sort)}
        LIMIT ${input.pageSize} OFFSET ${(input.page - 1) * input.pageSize}
      ) AS ids
  `);

  return page ?? { ids: [], totalItems: 0, };
}
