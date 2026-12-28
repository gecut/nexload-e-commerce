import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

import type { Product } from "../../generated/payload-types";

import { toProductCard } from "./product-card.mapper";

type ProductCard = ReturnType<typeof toProductCard>;

function groupByProduct<Row extends { product: number | { id: number } }>(rows: Row[]): Map<number, Row[]> {
  return Map.groupBy(rows, (row) => relationId(row.product));
}

/**
 * Cards for already-loaded products, in the given order, with the prices of `now`. The reads name what the public may
 * see and skip the access rules, because those hide the sale of a variant from a visitor.
 */
async function toProductCards(req: PayloadRequest, products: Product[], now: Date): Promise<ProductCard[]> {
  const productIds = products.map((product) => product.id);
  const brandIds = [...new Set(products.flatMap(({ brand }) => (brand == null ? [] : [relationId(brand)])))];
  const read = { overrideAccess: true, pagination: false, req, } as const;
  const [variants, media, brands] = await Promise.all([
    req.payload.find({
      ...read,
      collection: "product-variants",
      depth: 0,
      where: { and: [{ product: { in: productIds, }, }, { active: { equals: true, }, }], },
    }),
    req.payload.find({
      ...read,
      collection: "product-media",
      depth: 1,
      sort: "sortOrder",
      where: { product: { in: productIds, }, },
    }),
    brandIds.length === 0
      ? { docs: [], }
      : req.payload.find({ ...read, collection: "brands", depth: 0, where: { id: { in: brandIds, }, }, }),
  ]);
  const variantsByProduct = groupByProduct(variants.docs);
  const mediaByProduct = groupByProduct(media.docs);
  const brandById = new Map(brands.docs.map((brand) => [brand.id, brand]));

  return products.map((product) => toProductCard({
    brand: product.brand == null ? null : brandById.get(relationId(product.brand)) ?? null,
    media: mediaByProduct.get(product.id) ?? [],
    now,
    product,
    requestURL: req.url,
    variants: variantsByProduct.get(product.id) ?? [],
  }));
}

/**
 * Cards for `productIds`, keeping that order, with the prices of `now`. Ids that are not published in
 * Postgres are dropped, so a stale search index never shows a hidden product.
 */
export async function loadProductCards(req: PayloadRequest, productIds: number[], now: Date): Promise<ProductCard[]> {
  if (productIds.length === 0) return [];
  const found = await req.payload.find({
    collection: "products",
    depth: 0,
    joins: false,
    overrideAccess: true,
    pagination: false,
    req,
    where: { and: [{ id: { in: productIds, }, }, { status: { equals: "published", }, }], },
  });
  const byId = new Map(found.docs.map((product) => [product.id, product]));

  return toProductCards(
    req,
    productIds.flatMap((id) => byId.get(id) ?? []),
    now,
  );
}
