import type { PayloadRequest, RequiredDataFromCollectionSlug, Where } from "payload";

import { type cmsOperations, type SkippedCartItem } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type {
  Cart,
  CartItem,
  Product,
  ProductVariant,
} from "../../generated/payload-types";

import { writeCmsEvent } from "../../lib/logging";
import { lockCartsForUpdate } from "../../lib/postgres-transaction";
import { toMedia } from "../catalog/catalog.operations";
import { quotePricingItems } from "../catalog/pricing-resolver";
import { resolveDiscountEvaluation } from "../checkout/discount-resolver";
import { type CartOwner, hasValidCartOwnerAssertion } from "../customer-assertion";
import { readCommercePolicy } from "../settings/commerce-policy";
import { countSkippedByReason, type MergeLine, type MergeVariant, planCartMerge } from "./cart-merge";

type CartHandlers = CMSOperationHandlers<typeof cmsOperations>["carts"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function findActiveCart(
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

async function requireCart(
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

async function resolveCartPricing(req: PayloadRequest, cart: Cart) {
  const result = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id } },
  });

  const productIds = Array.from(
    new Set(
      result.docs.flatMap((item) => {
        if (typeof item.variant === "number") return [];
        const variant: ProductVariant = item.variant;

        if (typeof variant.product === "number") return [];

        return [variant.product.id];
      }),
    ),
  );

  const mediaResult =
    productIds.length > 0
      ? await req.payload.find({
          collection: "product-media",
          depth: 1,
          overrideAccess: false,
          pagination: false,
          req,
          sort: "sortOrder",
          where: { product: { in: productIds } },
        })
      : { docs: [] };

  const resolvedItems = result.docs.flatMap((item) => {
    if (typeof item.variant === "number") return [];
    const variant: ProductVariant = item.variant;

    if (typeof variant.product === "number") return [];
    const product: Product = variant.product;
    const primaryMediaDoc =
      mediaResult.docs.find(
        (m) => relationId(m.product) === product.id && m.isPrimary === true,
      ) ??
      mediaResult.docs.find((m) => relationId(m.product) === product.id);

    return [
      {
        item,
        product: {
          id: product.id,
          image: toMedia(primaryMediaDoc?.media, req.url),
          slug: product.slug,
          title: product.title,
        },
        variant,
      },
    ];
  });
  const quote = quotePricingItems(
    resolvedItems.map(({ item, variant }) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
      quantity: item.quantity,
      variantId: variant.id,
    })),
  );
  const items = resolvedItems.map(({ item, product, variant }, index) => {
    const line = quote.lineQuotes[index];

    if (!line) throw new Error("PRICING_QUOTE_INCOMPLETE");
    const tierReference = (tier: typeof line.appliedTier) =>
      tier
        ? {
            discountBasisPoints: tier.discountBasisPoints,
            minimumQuantity: tier.minimumQuantity,
          }
        : null;

    return {
      appliedTier: tierReference(line.appliedTier),
      baseUnitPrice: line.baseUnitPrice,
      id: item.id,
      lineTotal: line.lineTotal,
      nextTier: tierReference(line.nextTier),
      pricingSource: line.pricingSource,
      product,
      quantity: item.quantity,
      savingsAmount: line.savingsPerUnit * item.quantity,
      unitPrice: line.effectiveUnitPrice,
      variant: {
        id: variant.id,
        sku: variant.sku,
        title: variant.title,
      },
    };
  });

  return {
    discountItems: resolvedItems.map(({ product }, index) => ({
      lineTotal: quote.lineQuotes[index]?.lineTotal ?? 0,
      productId: product.id,
    })),
    projection: {
      id: String(cart.id),
      items,
      subtotal: quote.subtotal,
    },
  };
}

async function renderCart(req: PayloadRequest, cart: Cart) {
  return (await resolveCartPricing(req, cart)).projection;
}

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
async function mergeGuestCart(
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

export const cartHandlers: CartHandlers = {
  async clear({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, input))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input);
    await req.payload.delete({
      collection: "cart-items",
      overrideAccess: false,
      req,
      user: req.user,
      where: { cart: { equals: cart.id } },
    });

    return renderCart(req, cart);
  },

  async get({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, input))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input);

    return renderCart(req, cart);
  },

  async merge({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, { customerId: input.customerId }))
      throw errors.FORBIDDEN();
    if (!hasValidCartOwnerAssertion(req, { anonymousSessionId: input.anonymousSessionId }))
      throw errors.FORBIDDEN();

    const started = await initTransaction(req);

    try {
      const guestCart = await findActiveCart(req, { anonymousSessionId: input.anonymousSessionId });
      const merged = guestCart
        ? await mergeGuestCart(req, { customerId: input.customerId, guestCartId: guestCart.id })
        : { customerCart: await requireCart(req, { customerId: input.customerId }), skipped: [] };
      const cart = await renderCart(req, merged.customerCart);
      const skippedItems = merged.skipped;

      if (started) await commitTransaction(req);
      if (skippedItems.length > 0) {
        writeCmsEvent(
          "info",
          { event: "cart.merge.items_skipped", ...countSkippedByReason(skippedItems), },
          "Cart merge skipped guest lines",
        );
      }

      return { ...cart, skippedItems };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async quote({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, input))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input);
    const pricedCart = await resolveCartPricing(req, cart);
    const discount = await resolveDiscountEvaluation({
      customerId: input.customerId ?? 0,
      discountCode: input.discountCode,
      items: pricedCart.discountItems,
      req,
    });

    if (input.discountCode !== undefined && discount.discount === null) {
      throw errors.NOT_FOUND();
    }

    return {
      ...pricedCart.projection,
      discountedSubtotal: discount.result.discountedSubtotal,
      discountResult: discount.result,
      eligibleSubtotal: discount.result.eligibleSubtotal,
    };
  },

  async removeItem({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, input))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input);
    const item = await req.payload.findByID({
      collection: "cart-items",
      depth: 0,
      id: input.itemId,
      overrideAccess: false,
      req,
    });

    if (relationId(item.cart) !== cart.id) throw errors.FORBIDDEN();

    await req.payload.delete({
      collection: "cart-items",
      id: item.id,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return renderCart(req, cart);
  },

  async setItem({ errors, input, req }) {
    if (!hasValidCartOwnerAssertion(req, input))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input);
    const variant = await req.payload.findByID({
      collection: "product-variants",
      depth: 1,
      id: input.variantId,
      overrideAccess: false,
      req,
    });
    const product =
      typeof variant.product === "number" ? null : variant.product;

    if (
      variant.active === false ||
      (variant.stockQuantity ?? 0) < input.quantity ||
      (variant.stockQuantity ?? 0) <= 0 ||
      !product ||
      product.status !== "published"
    ) {
      throw errors.CONFLICT();
    }

    const existing = await req.payload.find({
      collection: "cart-items",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { cart: { equals: cart.id } },
          { variant: { equals: variant.id } },
        ],
      },
    });
    const item = existing.docs[0];

    if (item) {
      await req.payload.update({
        collection: "cart-items",
        data: { quantity: input.quantity },
        id: item.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
    } else {
      await req.payload.create({
        collection: "cart-items",
        data: { cart: cart.id, quantity: input.quantity, variant: variant.id },
        overrideAccess: false,
        req,
        user: req.user,
      });
    }

    return renderCart(req, cart);
  },
};
