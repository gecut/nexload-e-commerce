import type { PayloadRequest, Where } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { requireCustomer } from "@/modules/auth";
import { adjustStock } from "@/modules/catalog";
import { orderSummaryContext, toOrderSummary } from "@/modules/orders";
import { readCommercePolicy } from "@/modules/settings";
import {
  ensureTargetInvoice,
  isUniqueViolation,
  lockNewestCartForCustomer,
  postgresTransaction,
  writeCmsEvent,
} from "@/shared/lib";

import type { Order } from "../../generated/payload-types";
import type { CheckoutHandlers } from "./order-placement.types";

import { toAddressSnapshot, toOrderData, toOrderItemData } from "./_order-snapshot.mapper";
import { checkoutTotals, findShippingOption, resolveCheckout } from "./_resolve.service";
import { checkoutOperationError } from "./conflict.errors";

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
  return toOrderSummary(order, orderSummaryContext(await readCommercePolicy(req), {
    needsRefundDestination: false,
    takesReturns: false,
    verifying: false,
  }));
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

type PlaceOrderArgs = Parameters<CheckoutHandlers["placeOrder"]>[0];

/**
 * Whether `input` asks for what `order` already is: this total, this address and this shipping method. With another choice
 * the customer would pay for an order that they did not confirm, so they have to see that one first.
 */
async function hasSameChoices(req: PayloadRequest, order: Order, input: PlaceOrderArgs["input"]): Promise<boolean> {
  if (order.finalAmount !== input.expectedTotal) return false;
  const known = { depth: 0, disableErrors: true, overrideAccess: false, req, } as const;
  const address = await req.payload.findByID({ ...known, collection: "addresses", id: input.addressId, });
  const method = await req.payload.findByID({ ...known, collection: "shipping-methods", id: input.shippingMethodId, });

  if (!address || method?.code !== order.shippingMethodSnapshot.code) return false;
  const kept = order.shippingAddressSnapshot;

  return Object.entries(toAddressSnapshot(address)).every(([name, value]) => (kept[name as keyof typeof kept] ?? null) === value);
}

/** Places the order with the prices of `now`, the moment the call arrived: waiting for a lock changes no price. */
export async function placeOrderAt({ errors, input, req }: PlaceOrderArgs, now: Date) {
  await requireCustomer(req, errors, input.customerId);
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

        if (!order || !(await hasSameChoices(req, order, input))) throw errors.CONFLICT();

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
      now,
    });
    const { address, settings, } = checkout;

    if (!address) throw new Error("SHIPPING_METHOD_UNAVAILABLE");
    // An order ships only with the requested method. The method and the code were good for the amounts the customer saw,
    // so one that no longer fits, as after the start of a sale, is a changed price: a new preview shows what is left.
    const shipping = findShippingOption(checkout.shippingOptions, input.shippingMethodId);

    if (!shipping) throw errors.PRICE_CHANGED();
    const { finalAmount, shippingAmount, } = checkoutTotals(checkout, shipping);

    if (
      input.discountCode !== undefined &&
      (checkout.discount === null ||
        checkout.discountResult.status !== "applied")
    ) {
      throw errors.PRICE_CHANGED();
    }
    // The replay of a placed order was answered above, so a sale that ended since then never refuses it.
    if (finalAmount !== input.expectedTotal) throw errors.PRICE_CHANGED();
    const number = await nextOrderNumber(req, settings.orderNumberPrefix);
    const selectedDiscount = checkout.discount;

    if (selectedDiscount && !selectedDiscount.kind) {
      throw errors.CONFLICT();
    }
    const orderData = toOrderData(input, checkout, { address, finalAmount, number, shipping, shippingAmount, });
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
        data: toOrderItemData(order.id, resolved),
        overrideAccess: false,
        req,
        user: req.user,
      });
    }
    // Every change of several variants takes them in id order, or two of them could wait for each other for ever.
    for (const { quantity, variant } of checkout.items.toSorted((left, right) => left.variant.id - right.variant.id)) {
      await adjustStock(req, {
        actor: { id: String(input.customerId), type: "customer", },
        delta: -quantity,
        orderId: order.id,
        reason: "order-placed",
        variantId: variant.id,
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
        // Nobody reads the answer. Without this it would load the code with its tables while the code is locked.
        depth: 0,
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
    // The order is paid through an SDK invoice of its final amount that expires with the payment deadline.
    if (order.finalAmount > 0) await ensureTargetInvoice(req, { orderId: order.id, purpose: "full", targetType: "order", });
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
}

export const placeOrderHandler: CheckoutHandlers["placeOrder"] = (args) => placeOrderAt(args, new Date());
