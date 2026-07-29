import { cmsOperations } from "@repo/contracts/cms";

import { isStaff } from "../access";

import type { Media, Product, ProductVariant } from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { Where } from "payload";

type CatalogHandlers = CMSOperationHandlers<typeof cmsOperations>["catalog"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

function toMedia(media: Media | number | null | undefined) {
  if (!media || typeof media === "number" || !media.url) return null;
  return {
    alt: media.alt,
    height: media.height ?? null,
    id: media.id,
    url: media.url,
    width: media.width ?? null,
  };
}

function toProductCard(
  product: Product,
  variants: ProductVariant[],
  image: Media | number | null | undefined,
) {
  const prices = variants
    .filter((variant) => variant.active !== false && typeof variant.price === "number")
    .map((variant) => variant.price as number);

  return {
    id: product.id,
    image: toMedia(image),
    maximumPrice: prices.length > 0 ? Math.max(...prices) : 0,
    minimumPrice: prices.length > 0 ? Math.min(...prices) : 0,
    slug: product.slug,
    title: product.title,
  };
}

export const catalogHandlers: CatalogHandlers = {
  async getProductPage({ errors, input, req, }) {
    const products = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { slug: { equals: input.slug, }, },
          { status: { equals: "published", }, }
        ],
      },
    });
    const product = products.docs[0];
    if (!product) throw errors.NOT_FOUND();

    const [variantsResult, mediaResult] = await Promise.all([
      req.payload.find({
        collection: "product-variants",
        depth: 0,
        limit: 100,
        overrideAccess: false,
        req,
        sort: "price",
        where: {
          and: [
            { product: { equals: product.id, }, },
            { active: { equals: true, }, }
          ],
        },
      }),
      req.payload.find({
        collection: "product-media",
        depth: 1,
        limit: 100,
        overrideAccess: false,
        req,
        sort: "sortOrder",
        where: { product: { equals: product.id, }, },
      })
    ]);
    const gallery = mediaResult.docs
      .map((item) => toMedia(item.media))
      .filter((item): item is NonNullable<typeof item> => item !== null);
    const card = toProductCard(product, variantsResult.docs, mediaResult.docs[0]?.media);

    return {
      ...card,
      description: product.description ?? null,
      gallery,
      variants: variantsResult.docs.map((variant) => ({
        active: variant.active ?? true,
        compareAtPrice: variant.compareAtPrice ?? null,
        id: variant.id,
        price: variant.price ?? 0,
        sku: variant.sku,
        stockQuantity: variant.stockQuantity ?? 0,
        title: variant.title,
      })),
    };
  },

  async listStorefrontProducts({ input, req, }) {
    const filters: Where[] = [
      { status: { equals: "published", }, }
    ];

    if (input.query) filters.push({ title: { contains: input.query, }, });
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
        return { items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
      }
      const links = await req.payload.find({
        collection: "product-categories",
        depth: 0,
        limit: 1_000,
        overrideAccess: false,
        req,
        where: { category: { equals: category.id, }, },
      });
      constrainedProductIds.push(links.docs.map((link) => relationId(link.product)));
    }

    if (input.tags.length > 0) {
      const tags = await req.payload.find({
        collection: "tags",
        depth: 0,
        limit: input.tags.length,
        overrideAccess: false,
        req,
        where: { slug: { in: input.tags, }, },
      });
      if (tags.docs.length !== input.tags.length) {
        return { items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
      }
      const tagLinks = await req.payload.find({
        collection: "product-tags",
        depth: 0,
        limit: 1_000,
        overrideAccess: false,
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
        limit: 1_000,
        overrideAccess: false,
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
        return { items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
      }
      filters.push({ id: { in: intersection, }, });
    }

    const priceSort = input.sort === "price-asc" || input.sort === "price-desc";
    const result = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: priceSort ? 1_000 : input.pageSize,
      overrideAccess: false,
      page: priceSort ? 1 : input.page,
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
      ? [{ docs: [] as ProductVariant[], }, { docs: [], }]
      : await Promise.all([
        req.payload.find({
          collection: "product-variants",
          depth: 0,
          limit: 1_000,
          overrideAccess: false,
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
          limit: 1_000,
          overrideAccess: false,
          req,
          sort: "sortOrder",
          where: { product: { in: productIds, }, },
        })
      ]);

    return {
      items: pageProducts.map((product) => toProductCard(
        product,
        variantsResult.docs.filter((variant) => relationId(variant.product) === product.id),
        mediaResult.docs.find((item) => relationId(item.product) === product.id)?.media,
      )),
      page: input.page,
      pageSize: input.pageSize,
      totalItems: result.totalDocs,
      totalPages: Math.ceil(result.totalDocs / input.pageSize),
    };
  },

  async publishProduct({ errors, input, req, }) {
    if (!isStaff(req.user)) throw errors.FORBIDDEN();
    const variants = await req.payload.find({
      collection: "product-variants",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { product: { equals: input.productId, }, },
          { active: { equals: true, }, },
          { sku: { exists: true, }, }
        ],
      },
    });
    const variant = variants.docs[0];
    if (!variant || variant.price < 0 || (variant.stockQuantity ?? -1) < 0) {
      throw errors.CONFLICT();
    }
    const product = await req.payload.update({
      collection: "products",
      data: {
        publishedAt: new Date().toISOString(),
        publishedBy: req.user!.id,
        status: "published",
      },
      id: input.productId,
      overrideAccess: false,
      req,
      user: req.user,
    });
    return { productId: product.id, status: "published", };
  },
};
