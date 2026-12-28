import type { PayloadRequest } from "payload";

import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCartOwner } from "@/modules/auth";
import { resolveDiscountEvaluation } from "@/modules/checkout";
import { relationId, writeCmsEvent } from "@/shared/lib";

import type { Cart } from "../../generated/payload-types";

import { findActiveCart, requireCart } from "./_active-cart.service";
import { mergeGuestCart } from "./_guest-merge.service";
import { resolveCartPricing } from "./_pricing.service";
import { countSkippedByReason } from "./merge-plan.util";

type CartHandlers = CMSOperationHandlers<typeof cmsOperations>["carts"];

async function renderCart(req: PayloadRequest, cart: Cart) {
  return (await resolveCartPricing(req, cart, new Date())).projection;
}

export const cartHandlers: CartHandlers = {
  async clear({ errors, input, req }) {
    await requireCartOwner(req, errors, input);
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
    await requireCartOwner(req, errors, input);
    const cart = await requireCart(req, input);

    return renderCart(req, cart);
  },

  async merge({ errors, input, req }) {
    await requireCartOwner(req, errors, { customerId: input.customerId });
    await requireCartOwner(req, errors, { anonymousSessionId: input.anonymousSessionId });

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
    await requireCartOwner(req, errors, input);
    const cart = await requireCart(req, input);
    const now = new Date();
    const pricedCart = await resolveCartPricing(req, cart, now);
    const discount = await resolveDiscountEvaluation({
      customerId: input.customerId ?? 0,
      discountCode: input.discountCode,
      items: pricedCart.discountItems,
      now: now.toISOString(),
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
    await requireCartOwner(req, errors, input);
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
    await requireCartOwner(req, errors, input);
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
