import type { cmsOperations } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "@/modules/auth";
import { loadProductCards } from "@/modules/catalog";
import { isUniqueViolation, relationId } from "@/shared/lib";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

/** Every product on the list of the customer, the newest first. */
async function wishedProductIds(req: PayloadRequest, customerId: number): Promise<number[]> {
  const { docs } = await req.payload.find({
    collection: "wishlist-items",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    select: { product: true },
    sort: "-id",
    where: { customer: { equals: customerId } },
  });

  return docs.map(({ product }) => relationId(product));
}

async function isPublished(req: PayloadRequest, productId: number): Promise<boolean> {
  // The contract also lets an id through as text, which need not be a number.
  if (!Number.isInteger(productId)) return false;
  const { totalDocs } = await req.payload.count({
    collection: "products",
    overrideAccess: false,
    req,
    where: { and: [{ id: { equals: productId } }, { status: { equals: "published" } }] },
  });

  return totalDocs > 0;
}

export const wishlistHandlers: WishlistHandlers = {
  async add({ errors, input, req }) {
    const { id } = await requireCustomer(req, errors, input.customerId);
    const productId = Number(input.productId);

    const wished = await wishedProductIds(req, id);

    if (wished.includes(productId)) return { productIds: wished };
    if (!await isPublished(req, productId)) throw errors.NOT_FOUND();
    try {
      await req.payload.create({
        collection: "wishlist-items",
        data: { customer: id, product: productId },
        overrideAccess: false,
        req,
        user: req.user,
      });
    } catch (error) {
      // Another press at the same moment saved the product first.
      if (!isUniqueViolation(error, { collection: "wishlist-items", path: "product" })) throw error;
    }

    return { productIds: await wishedProductIds(req, id) };
  },

  async list({ errors, input, req }) {
    const { id } = await requireCustomer(req, errors, input.customerId);

    return loadProductCards(req, await wishedProductIds(req, id), new Date());
  },

  async remove({ errors, input, req }) {
    const { id } = await requireCustomer(req, errors, input.customerId);
    const productId = Number(input.productId);

    if (Number.isInteger(productId)) {
      await req.payload.delete({
        collection: "wishlist-items",
        overrideAccess: false,
        req,
        user: req.user,
        where: { and: [{ customer: { equals: id } }, { product: { equals: productId } }] },
      });
    }

    return { productIds: await wishedProductIds(req, id) };
  },
};
