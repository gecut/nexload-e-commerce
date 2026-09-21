import { cmsOperations } from "@repo/contracts/cms";

import { quotePricingItems } from "../catalog/pricing-resolver";
import { resolveDiscountEvaluation } from "../checkout/discount-resolver";
import { hasValidCustomerAssertion } from "../customer-assertion";

import type {
  Cart,
  Product,
  ProductVariant,
} from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";
import type { PayloadRequest } from "payload";

type CartHandlers = CMSOperationHandlers<typeof cmsOperations>["carts"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function findActiveCart(
  req: PayloadRequest,
  customerId: string | number,
) {
  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customer: { equals: customerId } },
        { status: { equals: "active" } },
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
    data: { customer: Number(customerId), status: "active" },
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

  const resolvedItems = result.docs.flatMap((item) => {
    if (typeof item.variant === "number") return [];
    const variant: ProductVariant = item.variant;
    if (typeof variant.product === "number") return [];
    const product: Product = variant.product;
    return [
      {
        item,
        product: {
          id: product.id,
          image: null,
          slug: product.slug,
          title: product.title,
        },
        variant,
      },
    ];
  });
  const quote = quotePricingItems(
    resolvedItems.map(({ item, variant }) => ({
      baseUnitPrice: variant.price ?? 0,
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

export const cartHandlers: CartHandlers = {
  async clear({ errors, input, req }) {
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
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
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
    return renderCart(req, cart);
  },

  async quote({ errors, input, req }) {
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
    const pricedCart = await resolveCartPricing(req, cart);
    const discount = await resolveDiscountEvaluation({
      customerId: input.customerId,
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
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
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

  async setItem({ errors, input, req }) {
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const cart = await requireCart(req, input.customerId);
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
