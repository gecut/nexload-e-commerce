import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import { readPostgres } from "@/shared/lib";

import type { CatalogHandlers } from "./product.types";

import { toCatalogCategory, toCatalogTag } from "./_taxonomy.mapper";
import { variantOffers } from "./_variant-offers.service";

type StorefrontFacets = Awaited<ReturnType<CatalogHandlers["listStorefrontFacets"]>>;

type PriceFacet = { hasSale: boolean | null; maximumPrice: null | string; minimumPrice: null | string };

/** What the filters of the shop offer: over all published products, not over the current filters. */
export async function readStorefrontFacets(req: PayloadRequest, now: Date): Promise<StorefrontFacets> {
  const [categories, tags, brands, [prices]] = await Promise.all([
    req.payload.find({
      collection: "categories",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      sort: ["sortOrder", "title"],
      where: { active: { equals: true, }, },
    }),
    req.payload.find({
      collection: "tags",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: "title",
    }),
    readPostgres<StorefrontFacets["brands"][number]>(req.payload, sql`
      SELECT brand.slug, brand.title, count(*)::int AS count
      FROM brands AS brand
      JOIN products AS product ON product.brand_id = brand.id AND product.status = 'published'
      GROUP BY brand.id
      ORDER BY brand.title, brand.id
    `),
    readPostgres<PriceFacet>(req.payload, sql`
      SELECT
        min(offer.unit_price) AS "minimumPrice",
        max(offer.unit_price) AS "maximumPrice",
        bool_or(offer.in_stock AND offer.on_sale) AS "hasSale"
      FROM (${variantOffers(now)}) AS offer
      JOIN products AS product ON product.id = offer.product_id AND product.status = 'published'
    `)
  ]);

  return {
    brands,
    categories: categories.docs.map((category) => toCatalogCategory(category, req.url)),
    hasSale: prices?.hasSale ?? false,
    priceRange: prices == null || prices.minimumPrice === null || prices.maximumPrice === null
      ? null
      : { maximumPrice: Number(prices.maximumPrice), minimumPrice: Number(prices.minimumPrice), },
    tags: tags.docs.map(toCatalogTag),
  };
}
