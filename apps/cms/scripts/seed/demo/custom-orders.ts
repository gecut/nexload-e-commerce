import { quoteCustomOrder } from "@repo/schema/custom-orders/pricing";
import sharp from "sharp";
import { match, P } from "ts-pattern";

import type { Customer } from "@/generated/payload-types";

import { customOrderHandlers, expireCustomOrder } from "@/modules/custom-orders";
import { createCustomOrder } from "@/modules/custom-orders/_create.operations";
import { resolveSelection } from "@/modules/custom-orders/_selection.service";
import { readCustomOrderCatalog } from "@/modules/custom-orders/catalog.operations";

import type { SeedRuntime } from "../seed-helpers";
import type { CustomOrderScenario } from "./custom-order-scenarios";
import type { DemoShop } from "./orders";
import type { ShopStory } from "./shop-story";

import { daysBefore, recordSeedAction, requiredMapValue, requiredSeedValue, SEED_CONTEXT } from "../seed-helpers";
import { customOrderScenarios } from "./custom-order-scenarios";
import { demoUuid } from "./demo-uuid";
import { calls } from "./operation-calls";
import { placementTime, tehranMoment } from "./order-schedule";
import { payTarget } from "./payment";
import { playStory } from "./shop-story";

type CustomOrderStory = { customOrderId: number; placedAt: Date; shop: DemoShop; story: ShopStory };

type StaffStep = "awaiting-balance" | "delivered" | "design-review" | "in-production" | "shipped";

/** The day after the placement and the hour in Tehran at which the shop takes each step. */
const stepTimes: Readonly<Record<StaffStep, readonly [day: number, hour: number]>> = {
  "awaiting-balance": [17, 16],
  delivered: [23, 12.5],
  "design-review": [1, 10.5],
  "in-production": [5, 9.5],
  shipped: [20, 14.5],
};

/** An unpaid deposit would expire within a day, and the expiry sends a message. This one waits as long as a demo lives. */
const OPEN_PAYMENT_DAYS = 30;

/** A simple mark that a customer could have drawn: a circle with a mountain in it. */
function drawArtwork(color: string): Promise<Buffer> {
  return sharp(Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="54" fill="none" stroke="${color}" stroke-width="7"/>
      <path d="M22 84 48 40l14 22 10-14 26 36z" fill="${color}"/>
    </svg>
  `)).png().toBuffer();
}

/** The names of the scenario as the ids of the catalog. */
function idsOf(
  catalog: Awaited<ReturnType<typeof readCustomOrderCatalog>>,
  { colors, fabric, model, placements }: CustomOrderScenario,
) {
  const entry = requiredSeedValue(catalog.models.find((candidate) => candidate.model.slug === model), `the hat model ${model}`);
  const methods = entry.placements.flatMap((placement) => placement.methods);

  return {
    colors: Object.entries(colors).map(([code, sizes]) => ({
      code,
      sizes: Object.entries(sizes).map(([title, quantity]) => ({
        quantity,
        sizeId: requiredSeedValue(entry.sizes.find((size) => size.title === title), `the size ${title}`).id,
      })),
    })),
    fabricId: requiredSeedValue(entry.fabrics.find((candidate) => candidate.title === fabric), `the fabric ${fabric}`).id,
    modelId: entry.model.id,
    placements: Object.entries(placements).map(([code, title]) => ({
      code,
      methodId: requiredSeedValue(methods.find((method) => method.title === title), `the method ${title}`).id,
    })),
    shippingMethodId: requiredSeedValue(
      catalog.shippingMethods.find((method) => method.code === "tipax"),
      "a carrier for custom orders",
    ).id,
  };
}

async function placeCustomOrder(
  shop: DemoShop,
  story: ShopStory,
  scenario: CustomOrderScenario,
  { customer, placedAt }: { customer: Customer; placedAt: Date },
): Promise<number> {
  const files = await Promise.all(Object.keys(scenario.placements).map(async (placementCode) => ({
    data: new Uint8Array(await drawArtwork(placementCode === "front" ? "#c8963e" : "#ffffff")),
    filename: `logo-${placementCode}.png`,
    placementCode,
  })));

  return story.asCustomer(placedAt, customer, async (req) => {
    const catalog = await readCustomOrderCatalog(req);
    const choice = {
      ...idsOf(catalog, scenario),
      addressId: requiredMapValue(shop.addressByPhone, scenario.buyer).id,
      customerId: customer.id,
      expectedDepositAmount: 0,
      expectedOrderTotal: 0,
      idempotencyKey: demoUuid(scenario.key),
      notes: scenario.notes ?? null,
    };
    const quote = quoteCustomOrder(resolveSelection(catalog, choice, files).pricing);

    if (quote.kind !== "quote") throw new Error(`The custom order ${scenario.key} is smaller than the model allows.`);
    const { id } = await createCustomOrder({
      errors: calls.createCustomOrder.errors,
      files,
      input: { ...choice, expectedDepositAmount: quote.depositAmount, expectedOrderTotal: quote.orderTotal, },
      req,
    });

    return Number(id);
  });
}

function pay({ customOrderId, story }: CustomOrderStory, purpose: "balance" | "deposit", paidAt: Date): Promise<void> {
  return story.asShop(paidAt, (req) => payTarget(req, { customOrderId, purpose, targetType: "custom-order", }));
}

async function step({ customOrderId, placedAt, shop, story }: CustomOrderStory, status: StaffStep, trackingCode?: string): Promise<void> {
  const [day, hour] = stepTimes[status];

  await story.asStaff(tehranMoment(placedAt, -day, hour), shop.support, (req) => customOrderHandlers.transition({
    ...calls.moveCustomOrder,
    input: { customOrderId, status, ...(status === "shipped" && trackingCode ? { trackingCode, } : {}), },
    req,
  }));
}

async function waitForDeposit(runtime: SeedRuntime, { customOrderId, story }: CustomOrderStory): Promise<void> {
  const deadline = daysBefore(runtime.now, -OPEN_PAYMENT_DAYS).toISOString();
  const write = { context: SEED_CONTEXT, overrideAccess: true, req: story.req, } as const;

  await story.req.payload.update({ ...write, collection: "custom-orders", data: { depositDeadline: deadline, }, id: customOrderId, });
  await story.req.payload.update({
    ...write,
    collection: "payment-invoices",
    data: { expiresAt: deadline, },
    where: { and: [{ "ref.type": { like: "custom-order", }, }, { "ref.refId": { equals: String(customOrderId), }, }], },
  });
}

/** Takes the order through the shop until it is where the scenario ends. */
async function makeHats(play: CustomOrderStory, { adjustment, end }: CustomOrderScenario): Promise<void> {
  const { customOrderId, placedAt, shop, story } = play;

  await pay(play, "deposit", new Date(placedAt.getTime() + 25 * 60_000));
  if (end.type === "deposit-paid") return;
  await step(play, "design-review");
  if (end.type === "cancelled") {
    await story.asStaff(tehranMoment(placedAt, -3, 13), shop.admin, (req) => customOrderHandlers.cancel({
      ...calls.cancelCustomOrder,
      input: { customOrderId, reason: end.reason, },
      req,
    }));

    return;
  }
  if (adjustment) {
    await story.asStaff(tehranMoment(placedAt, -2, 11), shop.admin, (req) => customOrderHandlers.addAdjustment({
      ...calls.addAdjustment,
      input: { customOrderId, ...adjustment, },
      req,
    }));
  }
  if (end.type === "design-review") return;
  await step(play, "in-production");
  if (end.type === "in-production") return;
  await step(play, "awaiting-balance");
  if (end.type === "awaiting-balance") return;
  await pay(play, "balance", tehranMoment(placedAt, -18, 20.2));
  if (end.type !== "shipped" && end.type !== "delivered") return;
  await step(play, "shipped", end.trackingCode);
  if (end.type === "delivered") await step(play, "delivered");
}

async function expire({ customOrderId, story }: CustomOrderStory): Promise<void> {
  const { depositDeadline } = await story.req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    id: customOrderId,
    overrideAccess: true,
    req: story.req,
  });

  // The job runs every minute.
  const expired = await story.asShop(
    new Date(Date.parse(depositDeadline) + 60_000),
    (req) => expireCustomOrder(req, customOrderId),
  );

  if (!expired) throw new Error("A demo custom order did not expire.");
}

/** Plays every custom order that is not there yet, the oldest first. */
export async function seedCustomOrders(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const scenario of customOrderScenarios) {
    const { totalDocs } = await runtime.payload.count({
      collection: "custom-orders",
      overrideAccess: true,
      where: { idempotencyKey: { equals: demoUuid(scenario.key), }, },
    });

    if (totalDocs > 0) continue;
    await playStory(runtime, shop, async (story) => {
      const customer = requiredMapValue(shop.customersByPhone, scenario.buyer);
      const placedAt = placementTime(runtime.now, scenario.placed);
      const customOrderId = await placeCustomOrder(shop, story, scenario, { customer, placedAt, });
      const play = { customOrderId, placedAt, shop, story, };

      await match(scenario.end)
        .with({ type: "awaiting-deposit", }, () => waitForDeposit(runtime, play))
        .with({ type: "expired", }, () => expire(play))
        .with(
          { type: P.union("awaiting-balance", "cancelled", "delivered", "deposit-paid", "design-review", "in-production", "ready-to-ship", "shipped"), },
          () => makeHats(play, scenario),
        )
        .exhaustive();
    });
    recordSeedAction(runtime.summary, "custom-orders", "created");
  }
  shop.clock.moveTo(runtime.now);
}
