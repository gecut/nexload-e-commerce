import type { DiscountEvaluationResult } from "@repo/schema";
import type { PayloadRequest, RequiredDataFromCollectionSlug, Where } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type {
  Address,
  Cart,
  CartItem,
  Customer,
  Discount,
  Order,
  Product,
  ProductVariant,
  ShippingMethod,
} from "../../generated/payload-types";

import { writeCmsEvent } from "../../lib/logging";
import { isUniqueViolation } from "../../lib/postgres-errors";
import {
  lockNewestCartForCustomer,
  lockProductsForPricing,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { quotePricingItems } from "../catalog/pricing-resolver";
import { adjustStock, StockError } from "../catalog/stock";
import { hasValidCustomerAssertion } from "../customer-assertion";
import { toOrderSummary } from "../orders/order-projection";
import { orderSummaryContext } from "../orders/order-transitions";
import { readCommercePolicy } from "../settings/commerce-policy";
import { readStoreSettings } from "../settings/store-settings";
import { checkoutOperationError, previewOperationError } from "./checkout-errors";
import { resolveDiscountEvaluation } from "./discount-resolver";

type CheckoutHandlers = CMSOperationHandlers<typeof cmsOperations>["checkout"];

type ResolvedItem = {
  appliedTier: {
    discountBasisPoints: number;
    minimumQuantity: number;
  } | null;
  baseUnitPrice: number;
  item: CartItem;
  lineTotal: number;
  product: Product;
  pricingSource: "base" | "tier";
  quantity: number;
  unitPrice: number;
  variant: ProductVariant;
};

type ResolvedCheckout = {
  address: Address;
  cart: Cart;
  customer: Customer;
  discount: Discount | null;
  discountResult: DiscountEvaluationResult;
  finalAmount: number;
  items: ResolvedItem[];
  shipping: ShippingMethod;
  shippingAmount: number;
  subtotal: number;
};

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function findCustomerOrderWhere(
  req: PayloadRequest,
  customerId: number,
  condition: Where,
): Promise<Order | null> {
  const result = await req.payload.find({
    collection: "orders",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: { and: [{ customer: { equals: customerId, }, }, condition] },
  });

  return result.docs[0] ?? null;
}

function findOrderByIdempotencyKey(req: PayloadRequest, customerId: number, idempotencyKey: string) {
  return findCustomerOrderWhere(req, customerId, { idempotencyKey: { equals: idempotencyKey, }, });
}

function findOrderBySourceCart(req: PayloadRequest, customerId: number, sourceCart: number) {
  return findCustomerOrderWhere(req, customerId, { sourceCart: { equals: sourceCart, }, });
}

/** A new order has no payment attempt; a replay answers the summary of the same checkout, so it reports none either. */
async function orderSummary(req: PayloadRequest, order: Order) {
  return toOrderSummary(order, orderSummaryContext(await readCommercePolicy(req), false));
}

async function nextOrderNumber(req: PayloadRequest, prefix: string): Promise<string> {
  const sequence = await postgresTransaction(req).execute<{
    value: string;
  }>(sql`
    SELECT nextval('commerce_order_number_seq')::text AS value
  `);
  const value = sequence.rows[0]?.value;

  if (typeof value !== "string") throw new Error("ORDER_SEQUENCE_UNAVAILABLE");

  return `${prefix}-${value.padStart(8, "0")}`;
}

type ResolveCheckoutOptions = {
  addressId: string | number;
  /** Restricts the lookup to this active cart. */
  cartId?: number;
  customerId: string | number;
  discountCode?: string;
  /** Locks the cart's products for pricing until the transaction ends. */
  lockPricing?: boolean;
  shippingMethodId?: string | number;
};

async function resolveCheckout(
  req: PayloadRequest,
  {
    addressId,
    cartId,
    customerId,
    discountCode,
    lockPricing = false,
    shippingMethodId,
  }: ResolveCheckoutOptions,
): Promise<ResolvedCheckout> {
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
        ...(cartId === undefined ? [] : [{ id: { equals: cartId } }]),
      ],
    },
  });
  const address = await req.payload.findByID({
    collection: "addresses",
    depth: 0,
    id: addressId,
    overrideAccess: false,
    req,
  });
  const shipping = await (shippingMethodId === undefined
    ? req.payload
        .find({
          collection: "shipping-methods",
          depth: 0,
          limit: 1,
          overrideAccess: false,
          req,
          sort: "sortOrder",
          where: { active: { equals: true } },
        })
        .then((result) => result.docs[0] ?? null)
    : req.payload.findByID({
        collection: "shipping-methods",
        depth: 0,
        id: shippingMethodId,
        overrideAccess: false,
        req,
      }));
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: false,
    req,
  });
  const cart = carts.docs[0];

  if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
  if (relationId(address.customer) !== Number(customerId)) {
    throw new Error("ADDRESS_OWNER_MISMATCH");
  }
  if (!shipping || shipping.active === false)
    throw new Error("SHIPPING_METHOD_INACTIVE");
  if (!customer.firstName?.trim() || !customer.lastName?.trim()) {
    throw new Error("CUSTOMER_PROFILE_INCOMPLETE");
  }

  const cartItems = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id } },
  });
  let baseItems = cartItems.docs.map((item) => {
    if (
      typeof item.variant === "number" ||
      typeof item.variant.product === "number"
    ) {
      throw new Error("CART_VARIANT_NOT_POPULATED");
    }
    const variant = item.variant;
    const product = variant.product;

    if (typeof product === "number")
      throw new Error("CART_VARIANT_NOT_POPULATED");
    if (
      variant.active === false ||
      product.status !== "published" ||
      (variant.stockQuantity ?? 0) < item.quantity
    ) {
      throw new StockError("INSUFFICIENT_STOCK");
    }

    return {
      item,
      product,
      quantity: item.quantity,
      variant,
    };
  });

  if (baseItems.length === 0) throw new Error("EMPTY_CART");
  if (lockPricing) {
    await lockProductsForPricing(
      req,
      baseItems.map(({ product }) => product.id),
    );
    const refreshedVariants = await req.payload.find({
      collection: "product-variants",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      where: { id: { in: baseItems.map(({ variant }) => variant.id) } },
    });
    const variantsById = new Map(
      refreshedVariants.docs.map((variant) => [variant.id, variant]),
    );
    baseItems = baseItems.map((item) => {
      const variant = variantsById.get(item.variant.id);

      if (!variant || typeof variant.product === "number") {
        throw new Error("CART_VARIANT_NOT_POPULATED");
      }
      if (
        variant.active === false ||
        variant.product.status !== "published" ||
        (variant.stockQuantity ?? 0) < item.quantity
      ) {
        throw new StockError("INSUFFICIENT_STOCK");
      }

      return { ...item, product: variant.product, variant };
    });
  }
  const pricing = quotePricingItems(
    baseItems.map(({ quantity, variant }) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
      quantity,
      variantId: variant.id,
    })),
  );
  const items: ResolvedItem[] = baseItems.map((item, index) => {
    const line = pricing.lineQuotes[index];

    if (!line) throw new Error("PRICING_QUOTE_INCOMPLETE");

    return {
      ...item,
      appliedTier: line.appliedTier,
      baseUnitPrice: line.baseUnitPrice,
      lineTotal: line.lineTotal,
      pricingSource: line.pricingSource,
      unitPrice: line.effectiveUnitPrice,
    };
  });
  const subtotal = pricing.subtotal;
  const discount = await resolveDiscountEvaluation({
    customerId,
    discountCode,
    items: items.map(({ lineTotal, product }) => ({
      lineTotal,
      productId: product.id,
    })),
    lockDiscount: lockPricing,
    req,
  });
  const shippingAmount =
    shipping.freeAbove &&
    discount.result.discountedSubtotal >= shipping.freeAbove
      ? 0
      : shipping.price;

  return {
    address,
    cart,
    customer,
    discount: discount.discount,
    discountResult: discount.result,
    finalAmount: discount.result.discountedSubtotal + shippingAmount,
    items,
    shipping,
    shippingAmount,
    subtotal,
  };
}

export const checkoutHandlers: CheckoutHandlers = {
  async placeOrder({ errors, input, req }) {
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const customerId = Number(input.customerId);
    const started = await initTransaction(req);

    try {
      // The cart lock serialises every placeOrder of this customer.
      const cart = await lockNewestCartForCustomer(req, customerId);
      const existing = await findOrderByIdempotencyKey(req, customerId, input.idempotencyKey);

      if (existing) {
        if (started) await commitTransaction(req);

        return orderSummary(req, existing);
      }
      if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
      const converted = await match(cart.status)
        .with("active", () => null)
        .with("abandoned", () => {
          throw new Error("ACTIVE_CART_NOT_FOUND");
        })
        .with("converted", async () => {
          const order = await findOrderBySourceCart(req, customerId, cart.id);

          if (!order) throw errors.CONFLICT();

          return order;
        })
        .exhaustive();

      if (converted) {
        if (started) await commitTransaction(req);

        return orderSummary(req, converted);
      }
      const checkout = await resolveCheckout(req, {
        addressId: input.addressId,
        cartId: cart.id,
        customerId: input.customerId,
        discountCode: input.discountCode,
        lockPricing: true,
        shippingMethodId: input.shippingMethodId,
      });

      if (
        input.discountCode !== undefined &&
        (checkout.discount === null ||
          checkout.discountResult.status !== "applied")
      ) {
        throw new Error("DISCOUNT_REJECTED");
      }
      const settings = await readStoreSettings(req);
      const number = await nextOrderNumber(req, settings.orderNumberPrefix);
      const selectedDiscount = checkout.discount;

      if (selectedDiscount && !selectedDiscount.kind) {
        throw errors.CONFLICT();
      }
      const discountSnapshot =
        selectedDiscount && selectedDiscount.kind
          ? {
              amount: checkout.discountResult.discountAmount,
              code: selectedDiscount.code,
              eligibleSubtotal: checkout.discountResult.eligibleSubtotal,
              kind: selectedDiscount.kind,
              scope: checkout.discountResult.scope,
              value:
                selectedDiscount.kind === "percentage"
                  ? (selectedDiscount.basisPoints ?? 0)
                  : (selectedDiscount.fixedAmount ?? 0),
            }
          : undefined;
      const orderData = {
        customer: Number(input.customerId),
        customerSnapshot: {
          firstName: checkout.customer.firstName ?? "",
          lastName: checkout.customer.lastName ?? "",
          phone: checkout.customer.phone,
        },
        discountAmount: checkout.discountResult.discountAmount,
        discountSnapshot,
        finalAmount: checkout.finalAmount,
        idempotencyKey: input.idempotencyKey,
        number,
        paymentDeadline: new Date(
          Date.now() + settings.paymentTimeoutMinutes * 60_000,
        ).toISOString(),
        shippingAddressSnapshot: {
          addressLine: checkout.address.addressLine,
          city: checkout.address.city,
          plaque: checkout.address.plaque,
          postalCode: checkout.address.postalCode,
          province: checkout.address.province,
          recipientFirstName: checkout.address.recipientFirstName,
          recipientLastName: checkout.address.recipientLastName,
          recipientPhone: checkout.address.recipientPhone,
          unit: checkout.address.unit ?? null,
        },
        shippingAmount: checkout.shippingAmount,
        shippingMethodSnapshot: {
          code: checkout.shipping.code,
          deliveryEstimate: checkout.shipping.deliveryEstimate,
          freeAbove: checkout.shipping.freeAbove ?? null,
          price: checkout.shippingAmount,
          title: checkout.shipping.title,
        },
        sourceCart: checkout.cart.id,
        status: "pending-payment",
        subtotal: checkout.subtotal,
      } satisfies RequiredDataFromCollectionSlug<"orders">;
      const order = await req.payload.create({
        collection: "orders",
        data: orderData,
        overrideAccess: false,
        req,
        user: req.user,
      });

      for (const resolved of checkout.items) {
        await req.payload.create({
          collection: "order-items",
          data: {
            lineTotal: resolved.lineTotal,
            order: order.id,
            product: resolved.product.id,
            productSnapshot: {
              productId: String(resolved.product.id),
              sku: resolved.variant.sku,
              slug: resolved.product.slug,
              title: resolved.product.title,
              variantId: String(resolved.variant.id),
              variantTitle: resolved.variant.title,
            },
            quantity: resolved.quantity,
            pricingSnapshot: {
              baseUnitPrice: resolved.baseUnitPrice,
              discountBasisPoints:
                resolved.appliedTier?.discountBasisPoints ?? null,
              effectiveUnitPrice: resolved.unitPrice,
              minimumQuantity: resolved.appliedTier?.minimumQuantity ?? null,
              source: resolved.pricingSource,
            },
            unitPrice: resolved.unitPrice,
            variant: resolved.variant.id,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
        await adjustStock(req, {
          actor: { id: String(input.customerId), type: "customer", },
          delta: -resolved.quantity,
          orderId: order.id,
          reason: "order-placed",
          variantId: resolved.variant.id,
        });
      }

      if (checkout.discount && checkout.discountResult.status === "applied") {
        await req.payload.create({
          collection: "discount-redemptions",
          data: {
            amount: checkout.discountResult.discountAmount,
            customer: Number(input.customerId),
            discount: checkout.discount.id,
            order: order.id,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
      }
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: String(input.customerId),
          actorName:
            `${checkout.customer.firstName} ${checkout.customer.lastName}`.trim(),
          actorType: "customer",
          metadata: {},
          order: order.id,
          type: "placed",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.update({
        collection: "carts",
        data: { status: "converted" },
        id: checkout.cart.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id },
          status: "pending",
          type: "order.placed",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);

      return orderSummary(req, order);
    } catch (error) {
      if (started) await killTransaction(req);
      if (isUniqueViolation(error, { collection: "orders", path: "idempotency", })) {
        // A parallel call with the same key committed first: answer with its order.
        const order = await findOrderByIdempotencyKey(req, customerId, input.idempotencyKey);

        if (order) {
          writeCmsEvent(
            "info",
            { event: "order.placement.replayed", orderId: order.id, outcome: "idempotent-replay", },
            "Order placement answered with the order of a parallel call",
          );

          return orderSummary(req, order);
        }
      }
      throw checkoutOperationError(errors, error);
    }
  },

  async preview({ errors, input, req }) {
    if (!hasValidCustomerAssertion(req, input.customerId))
      throw errors.FORBIDDEN();
    const startedAt = Date.now();

    try {
      const checkout = await resolveCheckout(req, {
        addressId: input.addressId,
        customerId: input.customerId,
        discountCode: input.discountCode,
        shippingMethodId: input.shippingMethodId,
      });

      if (input.discountCode !== undefined && checkout.discount === null) {
        throw new Error("DISCOUNT_NOT_FOUND");
      }
      const shippingMethods = await req.payload.find({
        collection: "shipping-methods",
        depth: 0,
        limit: 100,
        overrideAccess: false,
        req,
        sort: "sortOrder",
        where: { active: { equals: true } },
      });

      return {
        availableShippingMethods: shippingMethods.docs.map((method) => ({
          deliveryEstimate: method.deliveryEstimate,
          id: method.id,
          price:
            method.freeAbove &&
            checkout.discountResult.discountedSubtotal >= method.freeAbove
              ? 0
              : method.price,
          title: method.title,
        })),
        discountAmount: checkout.discountResult.discountAmount,
        discountedSubtotal: checkout.discountResult.discountedSubtotal,
        discountResult: checkout.discountResult,
        finalAmount: checkout.finalAmount,
        shippingAmount: checkout.shippingAmount,
        subtotal: checkout.subtotal,
      };
    } catch (error) {
      throw previewOperationError(errors, error, startedAt);
    }
  },
};
