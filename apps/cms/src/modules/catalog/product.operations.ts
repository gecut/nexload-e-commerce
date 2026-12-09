import { commitTransaction, initTransaction, killTransaction } from "payload";

import { EMPTY_REVIEW_AGGREGATES } from "@/modules/reviews";
import { isStaff } from "@/shared/lib";
import { formatSlug } from "@nexload-sdk/payload-fields";

import type { CatalogHandlers } from "./product.types";

import { getProductPageHandler } from "./_product-page.operations";
import { listStorefrontProductsHandler } from "./_storefront-products.operations";
import { toCatalogCategory, toCatalogTag } from "./_taxonomy.mapper";

export const catalogHandlers: CatalogHandlers = {
  async createProductQuick({ errors, input, req, }) {
    const ownsTransaction = await initTransaction(req);

    try {
      const product = await req.payload.create({
        collection: "products",
        data: {
          // Field access drops both aggregates; the stored row keeps the default 0.
          ...EMPTY_REVIEW_AGGREGATES,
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

  getProductPage: getProductPageHandler,

  async listStorefrontFacets({ req, }) {
    const [categories, tags, publishedProducts] = await Promise.all([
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
      categories: categories.docs.map((category) => toCatalogCategory(category, req.url)),
      priceRange: prices.length > 0
        ? {
          maximumPrice: Math.max(...prices),
          minimumPrice: Math.min(...prices),
        }
        : null,
      tags: tags.docs.map(toCatalogTag),
    };
  },

  listStorefrontProducts: listStorefrontProductsHandler,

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
