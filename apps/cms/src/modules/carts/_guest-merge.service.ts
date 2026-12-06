import type { PayloadRequest } from "payload";

import { type SkippedCartItem } from "@repo/contracts/cms";

import { type CartOwner } from "@/modules/auth";
import { readCommercePolicy } from "@/modules/settings";
import { lockCartsForUpdate, relationId } from "@/shared/lib";

import type {
  Cart,
  CartItem,
  ProductVariant,
} from "../../generated/payload-types";

import { requireCart } from "./_active-cart.service";
import { type MergeLine, type MergeVariant, planCartMerge } from "./merge-plan.util";

function toMergeLine(item: CartItem): MergeLine {
  return { itemId: item.id, quantity: item.quantity, variantId: relationId(item.variant) };
}

function toMergeVariant(variant: ProductVariant): MergeVariant {
  return {
    active: variant.active !== false,
    productPublished: typeof variant.product !== "number" && variant.product.status === "published",
    stockQuantity: variant.stockQuantity ?? 0,
    title: variant.title,
    variantId: variant.id,
  };
}

/**
 * Reads the titles of variants the service principal cannot read (inactive ones), so a dropped
 * line is reported by name. Selects only `title`, inside the caller's transaction.
 */
async function readUnreadableVariantTitles(req: PayloadRequest, variantIds: number[]): Promise<Map<number, string>> {
  if (variantIds.length === 0) return new Map();
  const found = await req.payload.find({
    collection: "product-variants",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { title: true },
    where: { id: { in: variantIds } },
  });

  return new Map(found.docs.map((variant) => [variant.id, variant.title]));
}

const MERGE_LOCK_ATTEMPTS = 3;

/**
 * Locks an active customer cart and the guest cart. A concurrent placeOrder can convert the
 * customer cart while this transaction waits for the lock; the next attempt then finds or
 * creates the fresh active cart and locks that one.
 */
async function lockMergeCarts(
  req: PayloadRequest,
  carts: { customerId: NonNullable<CartOwner["customerId"]>; guestCartId: number },
): Promise<{ customerCart: Cart; guestActive: boolean }> {
  for (let attempt = 0; attempt < MERGE_LOCK_ATTEMPTS; attempt += 1) {
    const customerCart = await requireCart(req, { customerId: carts.customerId });
    const locked = await lockCartsForUpdate(req, [customerCart.id, carts.guestCartId]);
    const statusOf = (cartId: number) => locked.find((cart) => cart.id === cartId)?.status;

    if (statusOf(customerCart.id) === "active") {
      return { customerCart, guestActive: statusOf(carts.guestCartId) === "active" };
    }
  }

  throw new Error("CART_MERGE_CUSTOMER_CART_UNSTABLE");
}

/** Bulk Local API writes report a per-document failure in `errors` instead of throwing. */
function assertBulkWriteSucceeded(result: { errors: unknown[] }): void {
  if (result.errors.length > 0) throw new Error("CART_MERGE_WRITE_FAILED");
}

/**
 * Moves the guest lines into an active customer cart inside the caller's transaction and
 * converts the guest cart. Returns the customer cart the lines went into.
 */
export async function mergeGuestCart(
  req: PayloadRequest,
  owners: { customerId: NonNullable<CartOwner["customerId"]>; guestCartId: number },
): Promise<{ customerCart: Cart; skipped: SkippedCartItem[] }> {
  const { customerCart, guestActive } = await lockMergeCarts(req, owners);
  const carts = { customerCartId: customerCart.id, guestCartId: owners.guestCartId };

  // The guest cart is the customer cart, or a parallel merge converted it while this one waited for the lock.
  if (carts.guestCartId === carts.customerCartId || !guestActive) return { customerCart, skipped: [] };

  const items = await req.payload.find({
    collection: "cart-items",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    sort: "id",
    where: { cart: { in: [carts.customerCartId, carts.guestCartId] } },
  });
  const guestItems = items.docs.filter((item) => relationId(item.cart) === carts.guestCartId);
  const variants = guestItems.length > 0
    ? await req.payload.find({
        collection: "product-variants",
        depth: 1,
        overrideAccess: false,
        pagination: false,
        req,
        where: { id: { in: guestItems.map((item) => relationId(item.variant)) } },
      })
    : { docs: [] };
  const unreadableTitles = await readUnreadableVariantTitles(
    req,
    guestItems.map((item) => relationId(item.variant)).filter((id) => !variants.docs.some((variant) => variant.id === id)),
  );
  const plan = planCartMerge({
    customerItems: items.docs.filter((item) => relationId(item.cart) === carts.customerCartId).map(toMergeLine),
    guestItems: guestItems.map(toMergeLine),
    maxQuantityPerLine: (await readCommercePolicy(req)).cart.maxQuantityPerLine,
    unreadableTitles,
    variants: variants.docs.map(toMergeVariant),
  });

  // Folded guest lines go first: a moved line must not meet a guest line of the same variant.
  if (plan.deleteItemIds.length > 0) {
    assertBulkWriteSucceeded(await req.payload.delete({
      collection: "cart-items",
      overrideAccess: false,
      req,
      user: req.user,
      where: { id: { in: plan.deleteItemIds } },
    }));
  }
  if (plan.moveItemIds.length > 0) {
    assertBulkWriteSucceeded(await req.payload.update({
      collection: "cart-items",
      data: { cart: carts.customerCartId },
      overrideAccess: false,
      req,
      user: req.user,
      where: { id: { in: plan.moveItemIds } },
    }));
  }
  for (const line of plan.setQuantities) {
    await req.payload.update({
      collection: "cart-items",
      data: { quantity: line.quantity },
      id: line.itemId,
      overrideAccess: false,
      req,
      user: req.user,
    });
  }
  await req.payload.update({
    collection: "carts",
    data: { status: "converted" },
    id: carts.guestCartId,
    overrideAccess: false,
    req,
    user: req.user,
  });

  return { customerCart, skipped: plan.skipped };
}
