import type { PayloadRequest, RequiredDataFromCollectionSlug, Where } from "payload";

import { type CartOwner } from "@/modules/auth";

import type { Cart } from "../../generated/payload-types";

export async function findActiveCart(
  req: PayloadRequest,
  owner: CartOwner,
) {
  const where: Where = owner.customerId !== undefined
    ? {
        and: [
          { customer: { equals: owner.customerId } },
          { status: { equals: "active" } },
        ],
      }
    : owner.anonymousSessionId !== undefined
      ? {
          and: [
            { anonymousSessionId: { equals: owner.anonymousSessionId } },
            { status: { equals: "active" } },
          ],
        }
      : { id: { equals: -1 } };

  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where,
  });

  return carts.docs[0] ?? null;
}

export async function requireCart(
  req: PayloadRequest,
  owner: CartOwner,
): Promise<Cart> {
  const existing = await findActiveCart(req, owner);

  if (existing) return existing;

  const data: RequiredDataFromCollectionSlug<"carts"> = owner.customerId !== undefined
    ? { customer: Number(owner.customerId), status: "active" }
    : { anonymousSessionId: String(owner.anonymousSessionId), status: "active" };

  return req.payload.create({
    collection: "carts",
    data,
    overrideAccess: false,
    req,
    user: req.user,
  });
}
