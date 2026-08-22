import { cmsOperations } from "@repo/contracts/cms";

import { loadProductPricing } from "../catalog/pricing-resolver";
import { hasValidCustomerAssertion } from "../customer-assertion";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

export const wishlistHandlers: WishlistHandlers = {
  async list({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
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
    const [variants, pricing] = productIds.length === 0
      ? [{ docs: [], }, { tierPrices: [], tiers: [], }]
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
              { active: { equals: true, }, },
            ],
          },
        }),
        loadProductPricing(req, productIds),
      ]);

    return products.map((product) => {
      const productVariants = variants.docs.filter((variant) => (
        (typeof variant.product === "number" ? variant.product : variant.product.id) === product.id
      ));
      const basePrices = productVariants.map((variant) => variant.price);
      const productTiers = pricing.tiers.filter((tier) => tier.productId === product.id);
      const tierIds = new Set(productTiers.map((tier) => tier.id));
      const activeVariantIds = new Set(productVariants.map((variant) => variant.id));
      const tierPrices = pricing.tierPrices
        .filter((price) => (
          tierIds.has(price.pricingTierId) && activeVariantIds.has(price.variantId)
        ))
        .map((price) => price.unitPrice);
      return {
        hasTierPricing: productTiers.length > 0,
        id: product.id,
        image: null,
        maximumPrice: basePrices.length > 0 ? Math.max(...basePrices) : 0,
        minimumPrice: basePrices.length > 0 ? Math.min(...basePrices) : 0,
        minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
        slug: product.slug,
        title: product.title,
      };
    });
  },

  async toggle({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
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
