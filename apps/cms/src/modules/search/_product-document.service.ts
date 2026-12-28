import type { PayloadRequest } from "payload";

import type { Product } from "@/generated/payload-types";

import { relationId } from "@/shared/lib";

import { type ProductSearchDocument, toProductSearchDocument } from "./product-document.mapper";

const REBUILD_BATCH_SIZE = 500;

type ProductSearchDocumentChanges = {
  upserts: ProductSearchDocument[];
  removals: number[];
};

/** Builds the documents of `products` with their variants, categories, tags and brand, and with the prices of now. */
async function documentsOf(req: PayloadRequest, products: Product[]): Promise<ProductSearchDocument[]> {
  if (products.length === 0) return [];
  const now = new Date();
  const productIds = products.map((product) => product.id);
  const brandIds = [...new Set(products.flatMap(({ brand }) => (brand == null ? [] : [relationId(brand)])))];
  const read = { depth: 0, overrideAccess: true, pagination: false, req, } as const;
  const [variants, categoryLinks, tagLinks] = await Promise.all([
    req.payload.find({ ...read, collection: "product-variants", where: { product: { in: productIds, }, }, }),
    req.payload.find({ ...read, collection: "product-categories", where: { product: { in: productIds, }, }, }),
    req.payload.find({ ...read, collection: "product-tags", where: { product: { in: productIds, }, }, }),
  ]);
  const categoryIds = [...new Set(categoryLinks.docs.map((link) => relationId(link.category)))];
  const tagIds = [...new Set(tagLinks.docs.map((link) => relationId(link.tag)))];
  const [categories, tags, brands] = await Promise.all([
    req.payload.find({ ...read, collection: "categories", where: { id: { in: categoryIds, }, }, }),
    req.payload.find({ ...read, collection: "tags", where: { id: { in: tagIds, }, }, }),
    req.payload.find({ ...read, collection: "brands", where: { id: { in: brandIds, }, }, }),
  ]);
  const parentIds = [...new Set(categories.docs.flatMap((category) => (category.parent == null ? [] : [relationId(category.parent)])))];
  const parents = await req.payload.find({ ...read, collection: "categories", where: { id: { in: parentIds, }, }, });
  const parentSlugs = new Map(parents.docs.map((parent) => [parent.id, parent.slug]));
  const categoryById = new Map(categories.docs.map((category) => [category.id, {
    parentSlug: category.parent == null ? null : (parentSlugs.get(relationId(category.parent)) ?? null),
    slug: category.slug,
    title: category.title,
  }]));
  const tagById = new Map(tags.docs.map((tag) => [tag.id, { slug: tag.slug, title: tag.title, }]));

  const brandById = new Map(brands.docs.map((brand) => [brand.id, { slug: brand.slug, title: brand.title, }]));

  return products.map((product) => toProductSearchDocument({
    brand: product.brand == null ? null : brandById.get(relationId(product.brand)) ?? null,
    categories: categoryLinks.docs
      .filter((link) => relationId(link.product) === product.id)
      .flatMap((link) => categoryById.get(relationId(link.category)) ?? []),
    now,
    product,
    tags: tagLinks.docs
      .filter((link) => relationId(link.product) === product.id)
      .flatMap((link) => tagById.get(relationId(link.tag)) ?? []),
    variants: variants.docs.filter((variant) => relationId(variant.product) === product.id),
  }));
}

/**
 * Re-reads `productIds` from Postgres. Published products become upserts;
 * missing or unpublished ones become removals.
 */
export async function loadProductSearchDocuments(
  req: PayloadRequest,
  productIds: number[],
): Promise<ProductSearchDocumentChanges> {
  if (productIds.length === 0) return { removals: [], upserts: [], };
  const { docs } = await req.payload.find({
    collection: "products",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: { id: { in: productIds, }, },
  });
  const published = docs.filter((product) => product.status === "published");
  const publishedIds = new Set(published.map((product) => product.id));

  return {
    removals: productIds.filter((id) => !publishedIds.has(id)),
    upserts: await documentsOf(req, published),
  };
}

/**
 * Every published product as documents, in batches of 500. Pages by id
 * (keyset), so a product published or removed during the scan does not shift
 * later batches.
 */
export async function* allPublishedProductDocuments(req: PayloadRequest): AsyncIterable<ProductSearchDocument[]> {
  let lastId = 0;

  for (;;) {
    const { docs } = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: REBUILD_BATCH_SIZE,
      overrideAccess: true,
      pagination: false,
      req,
      sort: "id",
      where: { and: [{ status: { equals: "published", }, }, { id: { greater_than: lastId, }, }], },
    });
    const last = docs.at(-1);

    if (last === undefined) return;
    yield await documentsOf(req, docs);
    if (docs.length < REBUILD_BATCH_SIZE) return;
    lastId = last.id;
  }
}
