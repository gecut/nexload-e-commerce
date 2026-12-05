import { type cmsOperations } from "@repo/contracts/cms";
import { minimumVariantTierPrice } from "@repo/schema";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "../customer-assertion";
import { ratingSummary } from "../reviews/review-aggregates";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

export const wishlistHandlers: WishlistHandlers = {
  async list({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const links = await req.payload.find({
      collection: "wishlist-items",
      depth: 1,
      limit: 100,
      overrideAccess: false,
      req,
      where: { customer: { equals: input.customerId, }, },
    });

    const products = links.docs.flatMap((link) => {
      if (typeof link.product === "number" || link.product.status !== "published") return [];

      return [link.product];
    });
    const productIds = products.map((product) => product.id);
    const variants = productIds.length === 0
      ? { docs: [], }
      : await req.payload.find({
        collection: "product-variants",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        where: {
          and: [
            { product: { in: productIds, }, },
            { active: { equals: true, }, },
          ],
        },
      });

    return products.map((product) => {
      const productVariants = variants.docs.filter((variant) => (
        (typeof variant.product === "number" ? variant.product : variant.product.id) === product.id
      ));
      const basePrices = productVariants.map((variant) => variant.price);
      const tierPrices = productVariants.flatMap((variant) => {
        const price = minimumVariantTierPrice(
          variant.price,
          variant.pricingTiers ?? [],
        );

        return price === null ? [] : [price];
      });

      return {
        hasTierPricing: productVariants.some((variant) => (variant.pricingTiers?.length ?? 0) > 0),
        id: product.id,
        image: null,
        maximumPrice: basePrices.length > 0 ? Math.max(...basePrices) : 0,
        minimumPrice: basePrices.length > 0 ? Math.min(...basePrices) : 0,
        minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
        rating: ratingSummary(product.reviewCount, product.ratingSum),
        slug: product.slug,
        title: product.title,
      };
    });
  },

  async toggle({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const existing = await req.payload.find({
      collection: "wishlist-items",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { customer: { equals: input.customerId, }, },
          { product: { equals: input.productId, }, }
        ],
      },
    });
    const link = existing.docs[0];

    if (link) {
      await req.payload.delete({
        collection: "wishlist-items",
        id: link.id,
        overrideAccess: false,
        req,
        user: req.user,
      });

      return { wished: false, };
    }

    await req.payload.create({
      collection: "wishlist-items",
      data: {
        customer: Number(input.customerId),
        product: Number(input.productId),
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { wished: true, };
  },
};
