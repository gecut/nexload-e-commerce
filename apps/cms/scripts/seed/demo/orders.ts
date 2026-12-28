import { match, P } from "ts-pattern";

import type { Customer, Order } from "@/generated/payload-types";

import { checkoutHandlers } from "@/modules/checkout";
import { expireOrder, orderHandlers } from "@/modules/orders";
import { paymentHandlers } from "@/modules/payments";

import type { SeedCatalog } from "../catalog";
import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";
import type { DemoCustomers } from "./customers";
import type { OrderScenario } from "./order-scenarios";
import type { ShopStory } from "./shop-story";
import type { DemoStaff } from "./staff";

import { daysBefore, recordSeedAction, requiredMapValue, requiredSeedValue, SEED_CONTEXT } from "../seed-helpers";
import { demoUuid } from "./demo-uuid";
import { calls } from "./operation-calls";
import { orderScenarios } from "./order-scenarios";
import { orderTimes, placementTime } from "./order-schedule";
import { payTarget } from "./payment";
import { playReturn } from "./returns";
import { playStory } from "./shop-story";

export type DemoShop = DemoCustomers & DemoStaff & { catalog: SeedCatalog; clock: SeedClock };

/** An unpaid order would expire within minutes, and the expiry sends a message. This one waits as long as a demo lives. */
const OPEN_PAYMENT_DAYS = 30;

export type OrderStory = {
  customer: Customer
  order: Pick<Order, "id">
  shop: DemoShop
  story: ShopStory
  times: ReturnType<typeof orderTimes>
};

async function placeOrder(shop: DemoShop, story: ShopStory, scenario: OrderScenario, placedAt: Date): Promise<{ id: number }> {
  const customer = requiredMapValue(shop.customersByPhone, scenario.buyer);
  const address = requiredMapValue(shop.addressByPhone, scenario.buyer);
  const { req } = story;
  const found = await req.payload.find({
    collection: "shipping-methods",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { code: { equals: scenario.shipping, }, },
  });
  const shippingMethodId = requiredSeedValue(found.docs[0], `the shipping method ${scenario.shipping}`).id;

  return story.asCustomer(placedAt, customer, async () => {
    const write = { context: SEED_CONTEXT, overrideAccess: true, req, } as const;
    const cart = await req.payload.create({ ...write, collection: "carts", data: { customer: customer.id, status: "active", }, });

    for (const [slug, index, quantity] of scenario.lines) {
      const variant = requiredSeedValue(requiredMapValue(shop.catalog.variantsByProductSlug, slug)[index], `variant ${index} of ${slug}`);

      await req.payload.create({ ...write, collection: "cart-items", data: { cart: cart.id, quantity, variant: variant.id, }, });
    }
    const choice = {
      addressId: address.id,
      customerId: customer.id,
      shippingMethodId,
      ...(scenario.discountCode ? { discountCode: scenario.discountCode, } : {}),
    };
    const { finalAmount } = await checkoutHandlers.preview({ ...calls.previewOrder, input: choice, req, });
    const { id } = await checkoutHandlers.placeOrder({
      ...calls.placeOrder,
      input: { ...choice, expectedTotal: finalAmount, idempotencyKey: demoUuid(scenario.key), },
      req,
    });

    return { id: Number(id), };
  });
}

async function keepPaymentOpen(runtime: SeedRuntime, { order, story }: OrderStory): Promise<void> {
  const deadline = daysBefore(runtime.now, -OPEN_PAYMENT_DAYS).toISOString();
  const write = { context: SEED_CONTEXT, overrideAccess: true, req: story.req, } as const;

  await story.req.payload.update({ ...write, collection: "orders", data: { paymentDeadline: deadline, }, id: order.id, });
  await story.req.payload.update({
    ...write,
    collection: "payment-invoices",
    data: { expiresAt: deadline, },
    where: { and: [{ "ref.type": { equals: "order", }, }, { "ref.refId": { equals: String(order.id), }, }], },
  });
}

async function expire({ order, story }: OrderStory): Promise<void> {
  const { paymentDeadline } = await story.req.payload.findByID({ collection: "orders", depth: 0, id: order.id, req: story.req, });
  // The job runs every minute.
  const expiresAt = new Date(Date.parse(paymentDeadline) + 60_000);

  if (!await story.asShop(expiresAt, (req) => expireOrder(req, order.id))) throw new Error("A demo order did not expire.");
}

function pay({ order, story, times }: OrderStory): Promise<void> {
  return story.asShop(
    times.paid,
    (req) => payTarget(req, { orderId: order.id, purpose: "full", targetType: "order", }),
  );
}

async function moveOn(
  { order, shop, story, times }: OrderStory,
  to: "delivered" | "processing" | "shipped",
  trackingCode?: string,
): Promise<void> {
  await story.asStaff(times[to], shop.support, (req) => orderHandlers.transition({
    ...calls.moveOrder,
    input: { orderId: order.id, status: to, ...(to === "shipped" && trackingCode ? { trackingCode, } : {}), },
    req,
  }));
}

async function cancelPaid(
  { customer, order, shop, story, times }: OrderStory,
  end: Extract<OrderScenario["end"], { type: "cancelled-after-payment" }>,
): Promise<void> {
  const { reason, transferReference } = end;

  await match(end.by)
    .with("admin", () => story.asStaff(times.cancelledPaid, shop.admin, (req) => (
      orderHandlers.cancelByStaff({ ...calls.cancelByStaff, input: { orderId: order.id, reason, }, req, })
    )))
    .with("customer", () => story.asCustomer(times.cancelledPaid, customer, (req) => (
      orderHandlers.cancel({ ...calls.cancelOrder, input: { customerId: customer.id, orderId: order.id, reason, }, req, })
    )))
    .exhaustive();
  // Without a transfer the refund waits for the shop, which is work for the panel to show.
  if (!transferReference) return;
  const refunds = await story.req.payload.find({
    collection: "order-refunds",
    depth: 0,
    overrideAccess: true,
    req: story.req,
    where: { "payment.order": { equals: order.id, }, },
  });
  const refund = requiredSeedValue(refunds.docs[0], "the refund of a cancelled order");

  await story.asStaff(times.refunded, shop.admin, (req) => paymentHandlers.settleRefund({
    ...calls.settleRefund,
    input: { refundId: refund.id, transferReference, transferredAt: times.refunded.toISOString(), },
    req,
  }));
}

async function playOrder(runtime: SeedRuntime, shop: DemoShop, scenario: OrderScenario): Promise<void> {
  await playStory(runtime, shop, async (story) => {
    const placedAt = placementTime(runtime.now, scenario.placed);
    const play: OrderStory = {
      customer: requiredMapValue(shop.customersByPhone, scenario.buyer),
      order: await placeOrder(shop, story, scenario, placedAt),
      shop,
      story,
      times: orderTimes(placedAt, scenario.shipping),
    };

    await match(scenario.end)
      .with({ type: "pending-payment", }, () => keepPaymentOpen(runtime, play))
      .with({ type: "expired", }, () => expire(play))
      .with({ type: "cancelled-before-payment", }, ({ reason }) => story.asCustomer(play.times.cancelledUnpaid, play.customer, async (req) => {
        await orderHandlers.cancel({
          ...calls.cancelOrder,
          input: { customerId: play.customer.id, orderId: play.order.id, reason, },
          req,
        });
      }))
      .with({ type: "paid", }, () => pay(play))
      .with({ type: "cancelled-after-payment", }, async (end) => {
        await pay(play);
        await cancelPaid(play, end);
      })
      .with({ type: P.union("processing", "shipped", "delivered"), }, async (end) => {
        await pay(play);
        await moveOn(play, "processing");
        if (end.type === "processing") return;
        await moveOn(play, "shipped", end.trackingCode);
        if (end.type === "delivered") await moveOn(play, "delivered");
      })
      .exhaustive();

    for (const scenarioReturn of scenario.returns ?? []) {
      await playReturn(play, scenarioReturn);
    }
  });
  recordSeedAction(runtime.summary, "orders", "created");
}

/** Plays every order that is not there yet, the oldest first. The shop's own operations write all its rows. */
export async function seedOrders(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const scenario of orderScenarios) {
    const { totalDocs } = await runtime.payload.count({
      collection: "orders",
      overrideAccess: true,
      where: { idempotencyKey: { equals: demoUuid(scenario.key), }, },
    });

    if (totalDocs === 0) await playOrder(runtime, shop, scenario);
  }
  shop.clock.moveTo(runtime.now);
}
