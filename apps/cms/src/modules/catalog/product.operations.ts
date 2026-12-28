import { commitTransaction, initTransaction, killTransaction } from "payload";

import { EMPTY_REVIEW_AGGREGATES } from "@/modules/reviews";
import { isStaff } from "@/shared/lib";
import { formatSlug } from "@nexload-sdk/payload-fields";

import type { CatalogHandlers } from "./product.types";

import { getProductPageHandler } from "./_product-page.operations";
import { readStorefrontFacets } from "./_storefront-facets.service";
import { listStorefrontProductsHandler } from "./_storefront-products.operations";

export const catalogHandlers: CatalogHandlers = {
  async createProductQuick({ errors, input, req, }) {
    const ownsTransaction = await initTransaction(req);

    try {
      const product = await req.payload.create({
        collection: "products",
        data: {
          // Field access drops the three numbers; the stored row keeps the default 0.
          ...EMPTY_REVIEW_AGGREGATES,
          salesScore: 0,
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
    return readStorefrontFacets(req, new Date());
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
