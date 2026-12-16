import type { Where } from "payload";

import { relationId } from "@/shared/lib";

import type { ProductVariant } from "../../generated/payload-types";
import type { CatalogHandlers } from "./product.types";

import { searchFilters } from "./_search-query.util";
import { toProductCard } from "./product-card.mapper";

export const listStorefrontProductsHandler: CatalogHandlers["listStorefrontProducts"] = async ({ input, req, }) => {
  const filters: Where[] = [
    { status: { equals: "published", }, }
  ];

  filters.push(...searchFilters(input.query));
  const constrainedProductIds: number[][] = [];

  if (input.category) {
    const categories = await req.payload.find({
      collection: "categories",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: { slug: { equals: input.category, }, },
    });
    const category = categories.docs[0];

    if (!category) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    // A parent category also lists the products filed only under its children.
    const children = await req.payload.find({
      collection: "categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { parent: { equals: category.id, }, },
    });
    const links = await req.payload.find({
      collection: "product-categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { category: { in: [category.id, ...children.docs.map((child) => child.id)], }, },
    });
    constrainedProductIds.push(links.docs.map((link) => relationId(link.product)));
  }

  if (input.tags.length > 0) {
    const requestedTags = [...new Set(input.tags)];
    const tags = await req.payload.find({
      collection: "tags",
      depth: 0,
      limit: requestedTags.length,
      overrideAccess: false,
      req,
      where: { slug: { in: requestedTags, }, },
    });

    if (tags.docs.length !== requestedTags.length) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    const tagLinks = await req.payload.find({
      collection: "product-tags",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { tag: { in: tags.docs.map((tag) => tag.id), }, },
    });
    const occurrences = new Map<number, number>();

    for (const link of tagLinks.docs) {
      const productId = relationId(link.product);
      occurrences.set(productId, (occurrences.get(productId) ?? 0) + 1);
    }
    constrainedProductIds.push(
      [...occurrences.entries()]
        .filter(([, count]) => count === tags.docs.length)
        .map(([productId]) => productId),
    );
  }

  const needsVariantQuery = input.minimumPrice != null
    || input.maximumPrice != null
    || input.sort !== "newest";
  let pricesByProduct = new Map<number, number[]>();

  if (needsVariantQuery) {
    const priceFilters: Where[] = [{ active: { equals: true, }, }];

    if (input.minimumPrice != null) {
      priceFilters.push({ price: { greater_than_equal: input.minimumPrice, }, });
    }
    if (input.maximumPrice != null) {
      priceFilters.push({ price: { less_than_equal: input.maximumPrice, }, });
    }
    const matchingVariants = await req.payload.find({
      collection: "product-variants",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { and: priceFilters, },
    });
    pricesByProduct = matchingVariants.docs.reduce((result, variant) => {
      const productId = relationId(variant.product);
      const values = result.get(productId) ?? [];
      values.push(variant.price);
      result.set(productId, values);

      return result;
    }, new Map<number, number[]>());
    constrainedProductIds.push([...pricesByProduct.keys()]);
  }

  if (constrainedProductIds.length > 0) {
    const intersection = constrainedProductIds.reduce((current, ids) => {
      const allowed = new Set(ids);

      return current.filter((id) => allowed.has(id));
    });

    if (intersection.length === 0) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    filters.push({ id: { in: intersection, }, });
  }

  const priceSort = input.sort === "price-asc" || input.sort === "price-desc";
  const result = await req.payload.find({
    collection: "products",
    depth: 0,
    overrideAccess: false,
    ...(priceSort
      ? { pagination: false as const }
      : { limit: input.pageSize, page: input.page }),
    req,
    sort: "-createdAt",
    where: { and: filters, },
  });
  const sortedProducts = priceSort
    ? [...result.docs].sort((left, right) => {
      const leftPrice = Math.min(...(pricesByProduct.get(left.id) ?? [0]));
      const rightPrice = Math.min(...(pricesByProduct.get(right.id) ?? [0]));

      return input.sort === "price-asc"
        ? leftPrice - rightPrice
        : rightPrice - leftPrice;
    })
    : result.docs;
  const pageStart = priceSort ? (input.page - 1) * input.pageSize : 0;
  const pageProducts = priceSort
    ? sortedProducts.slice(pageStart, pageStart + input.pageSize)
    : sortedProducts;
  const productIds = pageProducts.map((product) => product.id);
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

  return {
    facets: null,
    items: pageProducts.map((product) => toProductCard(
      product,
      variantsResult.docs.filter((variant) => relationId(variant.product) === product.id),
      mediaResult.docs.filter((item) => relationId(item.product) === product.id),
      req.url,
    )),
    page: input.page,
    pageSize: input.pageSize,
    totalItems: result.totalDocs,
    totalPages: Math.ceil(result.totalDocs / input.pageSize),
  };
};
