import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { ProductVariant } from "../../generated/payload-types";

import { toProductCard } from "../catalog/product-card-projection";
import { requireCustomer } from "../customer-assertion";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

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
    const [variants, media] = productIds.length === 0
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
              { active: { equals: true, }, },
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
      variants.docs.filter((variant) => relationId(variant.product) === product.id),
      media.docs.find((item) => (
        relationId(item.product) === product.id && item.isPrimary === true
      ))?.media,
      req.url,
    ));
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

    const product = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { id: { equals: input.productId, }, },
          { status: { equals: "published", }, },
        ],
      },
    });

    if (product.docs.length === 0) throw errors.NOT_FOUND();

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
