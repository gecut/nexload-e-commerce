import type { PayloadRequest } from "payload";

import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { quoteCustomOrder } from "@repo/schema/custom-orders/pricing";

import type { CustomOrder, Order, ProductVariant } from "@/generated/payload-types";

import { quoteVariantLines } from "@/modules/catalog";

import { requiredSeedValue } from "../../seed-helpers";
import { customOrderScenarios } from "../custom-order-scenarios";
import { demoUuid } from "../demo-uuid";
import { orderScenarios } from "../order-scenarios";
import { demoBuyers } from "../people";

const everything = { depth: 0, overrideAccess: true, pagination: false, } as const;

/**
 * Compares the demo orders with their stories, and prices their lines again at the time of the order. Only the orders of the demo: the catalog keeps
 * no old prices, and a price that changed since a real order says nothing about that order.
 */
export async function checkDemoOrders(req: PayloadRequest): Promise<string[]> {
  const orders = await req.payload.find({
    ...everything,
    collection: "orders",
    req,
    where: { idempotencyKey: { in: orderScenarios.map(({ key }) => demoUuid(key)), }, },
  });
  const problems = orders.docs.length === orderScenarios.length ? [] : ["a demo order is missing"];

  for (const order of orders.docs) {
    const items = await req.payload.find({ ...everything, collection: "order-items", req, where: { order: { equals: order.id, }, }, });
    const scenario = requiredSeedValue(orderScenarios.find(({ key }) => demoUuid(key) === order.idempotencyKey), "the story of an order");
    const lines: { quantity: number; variant: ProductVariant }[] = [];

    for (const { quantity, variant } of items.docs) {
      if (typeof variant !== "number") throw new Error("A demo line has no variant.");
      lines.push({ quantity, variant: await req.payload.findByID({ ...everything, collection: "product-variants", id: variant, req, }), });
    }

    if (!keepsBuyer(order, scenario.buyer, scenario.shipping)) problems.push(`order ${order.number} does not keep its buyer, address or carrier`);
    const quote = quoteVariantLines(lines, new Date(order.createdAt));

    for (const [index, line] of quote.lineQuotes.entries()) {
      const item = items.docs[index];
      const sold = lines[index]?.variant;

      if (item?.productSnapshot.sku !== sold?.sku || item?.productSnapshot.variantTitle !== sold?.title
        || item?.productSnapshot.slug !== scenario.lines[index]?.[0]) {
        problems.push(`line ${String(item?.id)} of order ${order.number} does not keep the product it sold`);
      }
      if (item?.unitPrice === line.effectiveUnitPrice && item.lineTotal === line.lineTotal
        && item.pricingSnapshot.baseUnitPrice === line.baseUnitPrice && item.pricingSnapshot.source === line.pricingSource) continue;
      problems.push(`the price of line ${String(item?.id)} of order ${order.number} is not that of its day`);
    }
  }

  return problems;
}

type Snapshots = Pick<CustomOrder | Order, "customer" | "customerSnapshot" | "shippingAddressSnapshot" | "shippingMethodSnapshot">;

/** Whether an order of the demo wrote down the buyer, the address and the carrier of its story. */
function keepsBuyer(order: Snapshots, buyer: string, shipping: string): boolean {
  const person = requiredSeedValue(demoBuyers.find(({ phone }) => phone === buyer), "the buyer of a demo order");
  const { customerSnapshot: customer, shippingAddressSnapshot: address } = order;

  return customer.phone === person.phone && customer.firstName === person.firstName && customer.lastName === person.lastName
    && address.recipientPhone === person.phone && address.recipientFirstName === person.firstName
    && address.recipientLastName === person.lastName && address.postalCode === person.address.postalCode
    && address.city === person.address.city && address.addressLine === person.address.addressLine
    && order.shippingMethodSnapshot.code === shipping;
}

/** Prices the demo custom orders again, from the choices, prices and discounts that each one stored. */
export async function checkDemoCustomOrders(req: PayloadRequest): Promise<string[]> {
  const { docs } = await req.payload.find({
    ...everything,
    collection: "custom-orders",
    req,
    where: { idempotencyKey: { in: customOrderScenarios.map(({ key }) => demoUuid(key)), }, },
  });
  const problems = docs.length === customOrderScenarios.length ? [] : ["a demo custom order is missing"];

  for (const order of docs) {
    const scenario = requiredSeedValue(
      customOrderScenarios.find(({ key }) => demoUuid(key) === order.idempotencyKey),
      "the story of a custom order",
    );

    if (!keepsBuyer(order, scenario.buyer, "tipax")) problems.push(`custom order ${order.number} does not keep its buyer, address or carrier`);
    const snapshot = configurationSnapshotSchema.parse(order.configurationSnapshot);
    const quote = quoteCustomOrder({
      colors: snapshot.colors.map(({ code, quantity }) => ({ colorCode: code, quantity, })),
      config: {
        depositRateBasisPoints: order.depositRateBasisPoints,
        fullBoltDiscountBasisPoints: snapshot.fullBoltDiscountBasisPoints,
        quantityTiers: snapshot.appliedTier ? [snapshot.appliedTier] : [],
        tax: {
          enabled: order.taxSnapshot?.rateBasisPoints != null,
          pricesIncludeTax: order.taxSnapshot?.pricesIncludeTax ?? false,
          rateBasisPoints: order.taxSnapshot?.rateBasisPoints ?? 0,
        },
      },
      fabric: snapshot.fabric,
      model: { ...snapshot.model, minimumOrderQuantity: 1, },
      placementUnitPrices: snapshot.placements.map(({ unitPrice }) => unitPrice),
    });

    if (quote.kind === "quote" && quote.orderTotal === order.orderTotal && quote.depositAmount === order.depositAmount
      && quote.lines.every(({ lineTotal }, index) => lineTotal === snapshot.colors[index]?.lineTotal)) continue;
    problems.push(`the price of custom order ${order.number} is not that of its choices`);
  }

  return problems;
}
