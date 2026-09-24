import { formatSlug } from "@nexload-sdk/payload-fields";
import { cmsOperations } from "@repo/contracts/cms";
import { minimumVariantTierPrice, quoteVariantPricing } from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { cmsEnv } from "../../lib/env";
import { isStaff } from "../access";

import type {
  Category,
  Media,
  Product,
  ProductVariant,
  Tag,
} from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { Where } from "payload";

type CatalogHandlers = CMSOperationHandlers<typeof cmsOperations>["catalog"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

export function toMedia(media: Media | number | null | undefined, requestURL?: string) {
  if (!media || typeof media === "number" || !media.url) return null;
  const baseUrl = cmsEnv.cdnUrl || requestURL;
  if (!baseUrl) throw new TypeError("CMS operation request URL or CDN_URL is unavailable.");
  return {
    alt: media.alt,
    cardUrl: media.sizes?.card?.url ? new URL(media.sizes.card.url, baseUrl).toString() : null,
    height: media.height ?? null,
    id: media.id,
    largeUrl: media.sizes?.large?.url ? new URL(media.sizes.large.url, baseUrl).toString() : null,
    thumbnailUrl: media.sizes?.thumbnail?.url ? new URL(media.sizes.thumbnail.url, baseUrl).toString() : null,
    url: new URL(media.url, baseUrl).toString(),
    width: media.width ?? null,
  };
}

function toCategory(category: Category, requestURL?: string) {
  return {
    description: category.description ?? null,
    id: category.id,
    image: toMedia(category.image, requestURL),
    slug: category.slug,
    title: category.title,
  };
}

function toTag(tag: Tag) {
  return { id: tag.id, slug: tag.slug, title: tag.title, };
}

function populatedRelation<T extends { id: number }>(value: number | T): T | null {
  return typeof value === "number" ? null : value;
}

function productPricingTiers(variant: ProductVariant) {
  const pricingTiers = variant.pricingTiers ?? [];
  return pricingTiers.map((tier) => {
    const quote = quoteVariantPricing([{
      baseUnitPrice: variant.price ?? 0,
      pricingTiers,
      quantity: tier.minimumQuantity,
      variantId: variant.id,
    }]);
    return {
      ...tier,
      unitPrice: quote.lineQuotes[0]?.effectiveUnitPrice ?? variant.price ?? 0,
    };
  });
}

function toProductCard(
  product: Product,
  variants: ProductVariant[],
  image: Media | number | null | undefined,
  requestURL?: string,
) {
  const activeVariants = variants.filter((variant) => (
    variant.active !== false && typeof variant.price === "number"
  ));
  const prices = activeVariants.map((variant) => variant.price as number);
  const tierPrices = activeVariants.flatMap((variant) => {
    const price = minimumVariantTierPrice(
      variant.price as number,
      variant.pricingTiers ?? [],
    );
    return price === null ? [] : [price];
  });

  return {
    hasTierPricing: activeVariants.some((variant) => (variant.pricingTiers?.length ?? 0) > 0),
    id: product.id,
    image: toMedia(image, requestURL),
    maximumPrice: prices.length > 0 ? Math.max(...prices) : 0,
    minimumPrice: prices.length > 0 ? Math.min(...prices) : 0,
    minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
    slug: product.slug,
    title: product.title,
  };
}

export const catalogHandlers: CatalogHandlers = {
  async createProductQuick({ errors, input, req, }) {
    const ownsTransaction = await initTransaction(req);
    try {
      const product = await req.payload.create({
        collection: "products",
        data: {
          slug: input.slug ?? formatSlug(input.title),
          slugLock: input.slugLock ?? true,
          status: "draft",
          title: input.title,
        },
        draft: false,
        overrideAccess: false,
        req,
        user: req.user,
      });
      const variant = await req.payload.create({
        collection: "product-variants",
        data: {
          active: true,
          price: input.price,
          product: product.id,
          sku: input.sku,
          stockQuantity: input.stockQuantity,
          title: "تنوع پیش‌فرض",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      await Promise.all(input.categoryIds.map((category) => req.payload.create({
        collection: "product-categories",
        data: { category, product: product.id, },
        overrideAccess: false,
        req,
        user: req.user,
      })));
      await Promise.all((input.tagIds ?? []).map((tag) => req.payload.create({
        collection: "product-tags",
        data: { product: product.id, tag, },
        overrideAccess: false,
        req,
        user: req.user,
      })));
      for (const media of input.mediaIds ?? []) {
        await req.payload.create({
          collection: "product-media",
          data: { media, product: product.id, },
          overrideAccess: false,
          req,
          user: req.user,
        });
      }

      if (ownsTransaction) await commitTransaction(req);
      return { productId: product.id, status: "draft", variantId: variant.id, };
    } catch (error) {
      if (ownsTransaction) await killTransaction(req);
      throw errors.CONFLICT({ cause: error, });
    }
  },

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

    const [variantsResult, mediaResult, categoryLinks, tagLinks] = await Promise.all([
      req.payload.find({
        collection: "product-variants",
        depth: 0,
        overrideAccess: false,
        pagination: false,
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
      }),
      req.payload.find({
        collection: "product-categories",
        depth: 1,
        limit: 100,
        overrideAccess: false,
        req,
        where: { product: { equals: product.id, }, },
      }),
      req.payload.find({
        collection: "product-tags",
        depth: 1,
        limit: 100,
        overrideAccess: false,
        req,
        where: { product: { equals: product.id, }, },
      }),
    ]);
    const gallery = mediaResult.docs
      .map((item) => toMedia(item.media, req.url))
      .filter((item): item is NonNullable<typeof item> => item !== null);
    const card = toProductCard(
      product,
      variantsResult.docs,
      mediaResult.docs.find((item) => item.isPrimary === true)?.media,
      req.url,
    );

    return {
      ...card,
      categories: categoryLinks.docs.flatMap((link) => {
        const category = populatedRelation(link.category);
        return category ? [toCategory(category, req.url)] : [];
      }),
      description: product.description ?? null,
      gallery,
      tags: tagLinks.docs.flatMap((link) => {
        const tag = populatedRelation(link.tag);
        return tag ? [toTag(tag)] : [];
      }),
      variants: variantsResult.docs.map((variant) => ({
        active: variant.active ?? true,
        compareAtPrice: variant.compareAtPrice ?? null,
        id: variant.id,
        price: variant.price ?? 0,
        pricingTiers: productPricingTiers(variant),
        sku: variant.sku,
        stockQuantity: variant.stockQuantity ?? 0,
        title: variant.title,
      })),
    };
  },

  async listStorefrontFacets({ req, }) {
    const [categories, tags, publishedProducts] = await Promise.all([
      req.payload.find({
        collection: "categories",
        depth: 1,
        overrideAccess: false,
        pagination: false,
        req,
        sort: "title",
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
      req.payload.find({
        collection: "products",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        where: { status: { equals: "published", }, },
      }),
    ]);
    const productIds = publishedProducts.docs.map((product) => product.id);
    const activeVariants = productIds.length > 0
      ? await req.payload.find({
        collection: "product-variants",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        where: {
          and: [
            { active: { not_equals: false, }, },
            { product: { in: productIds, }, },
          ],
        },
      })
      : undefined;
    const prices = activeVariants?.docs.flatMap((variant) => (
      typeof variant.price === "number" ? [variant.price] : []
    )) ?? [];

    return {
      categories: categories.docs.map((category) => toCategory(category, req.url)),
      priceRange: prices.length > 0
        ? {
          maximumPrice: Math.max(...prices),
          minimumPrice: Math.min(...prices),
        }
        : null,
      tags: tags.docs.map(toTag),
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
        overrideAccess: false,
        pagination: false,
        req,
        where: { category: { equals: category.id, }, },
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
        return { items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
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
        return { items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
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
      items: pageProducts.map((product) => toProductCard(
        product,
        variantsResult.docs.filter((variant) => relationId(variant.product) === product.id),
        mediaResult.docs.find((item) => (
          relationId(item.product) === product.id && item.isPrimary === true
        ))?.media,
        req.url,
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
