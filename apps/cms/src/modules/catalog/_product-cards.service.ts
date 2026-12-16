import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

import type { Product, ProductVariant } from "../../generated/payload-types";

import { toProductCard } from "./product-card.mapper";

/** Cards for already-loaded products, in the given order: active variants and media come from Postgres. */
export async function toProductCards(
  req: PayloadRequest,
  products: Product[],
): Promise<Array<ReturnType<typeof toProductCard>>> {
  const productIds = products.map((product) => product.id);
  const [variantsResult, mediaResult] = productIds.length === 0
    ? [
      { docs: [] as ProductVariant[], },
      { docs: [], },
    ]
    : await Promise.all([
      req.payload.find({
        collection: "product-variants",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        where: {
          and: [
            { product: { in: productIds, }, },
            { active: { equals: true, }, }
          ],
        },
      }),
      req.payload.find({
        collection: "product-media",
        depth: 1,
        overrideAccess: false,
        pagination: false,
        req,
        sort: "sortOrder",
        where: { product: { in: productIds, }, },
      }),
    ]);

  return products.map((product) => toProductCard(
    product,
    variantsResult.docs.filter((variant) => relationId(variant.product) === product.id),
    mediaResult.docs.filter((item) => relationId(item.product) === product.id),
    req.url,
  ));
}

/**
 * Cards for `productIds`, keeping that order. Ids that are not published in
 * Postgres are dropped, so a stale search index never shows a hidden product.
 */
export async function loadProductCards(
  req: PayloadRequest,
  productIds: number[],
): Promise<Array<ReturnType<typeof toProductCard>>> {
  if (productIds.length === 0) return [];
  const found = await req.payload.find({
    collection: "products",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: { and: [{ id: { in: productIds, }, }, { status: { equals: "published", }, }], },
  });
  const byId = new Map(found.docs.map((product) => [product.id, product]));

  return toProductCards(
    req,
    productIds.flatMap((id) => byId.get(id) ?? []),
  );
}
