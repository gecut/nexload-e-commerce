import { cmsOperations } from "@repo/contracts/cms";

import { hasValidCustomerAssertion } from "../customer-assertion";

import type { Cart, Product, ProductVariant } from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { PayloadRequest } from "payload";

type CartHandlers = CMSOperationHandlers<typeof cmsOperations>["carts"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function findActiveCart(req: PayloadRequest, customerId: string | number) {
  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customer: { equals: customerId, }, },
        { status: { equals: "active", }, }
      ],
    },
  });
  return carts.docs[0] ?? null;
}

async function requireCart(
  req: PayloadRequest,
  customerId: string | number,
): Promise<Cart> {
  const existing = await findActiveCart(req, customerId);
  if (existing) return existing;

  return req.payload.create({
    collection: "carts",
    data: { customer: Number(customerId), status: "active", },
    overrideAccess: false,
    req,
    user: req.user,
  });
}

async function renderCart(req: PayloadRequest, cart: Cart) {
  const result = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    limit: 100,
    overrideAccess: false,
    req,
    where: { cart: { equals: cart.id, }, },
  });

  const items = result.docs.flatMap((item) => {
    if (typeof item.variant === "number") return [];
    const variant: ProductVariant = item.variant;
    if (typeof variant.product === "number") return [];
    const product: Product = variant.product;
    const unitPrice = variant.price ?? 0;

    return [{
      id: item.id,
      lineTotal: unitPrice * item.quantity,
      product: {
        id: product.id,
        image: null,
        slug: product.slug,
        title: product.title,
      },
      quantity: item.quantity,
      unitPrice,
      variant: {
        id: variant.id,
        sku: variant.sku,
        title: variant.title,
      },
    }];
  });

  return {
    id: String(cart.id),
    items,
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
  };
}

export const cartHandlers: CartHandlers = {
  async clear({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
    await req.payload.delete({
      collection: "cart-items",
      overrideAccess: false,
      req,
      user: req.user,
      where: { cart: { equals: cart.id, }, },
    });
    return renderCart(req, cart);
  },

  async get({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
    return renderCart(req, cart);
  },

  async removeItem({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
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

  async setItem({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
    const variant = await req.payload.findByID({
      collection: "product-variants",
      depth: 0,
      id: input.variantId,
      overrideAccess: false,
      req,
    });
    if (variant.active === false) throw errors.CONFLICT();

    const existing = await req.payload.find({
      collection: "cart-items",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { cart: { equals: cart.id, }, },
          { variant: { equals: variant.id, }, }
        ],
      },
    });
    const item = existing.docs[0];
    if (item) {
      await req.payload.update({
        collection: "cart-items",
        data: { quantity: input.quantity, },
        id: item.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
    } else {
      await req.payload.create({
        collection: "cart-items",
        data: { cart: cart.id, quantity: input.quantity, variant: variant.id, },
        overrideAccess: false,
        req,
        user: req.user,
      });
    }
    return renderCart(req, cart);
  },
};
