import { readFile } from "node:fs/promises";

import sharp from "sharp";
import { match } from "ts-pattern";

import { returnHandlers } from "@/modules/returns";

import type { ReturnScenario } from "./order-scenarios";
import type { OrderStory } from "./orders";

import { requiredSeedValue } from "../seed-helpers";
import { seedAssetPath } from "../source-data";
import { calls } from "./operation-calls";

const HOUR = 3_600_000;
const DECIDED_AFTER_HOURS = 20;
const CLOSED_AFTER_HOURS = 92;

/** What a customer would photograph: the product, and the place where it is broken. */
async function takePhotos(count: number): Promise<{ contentBase64: string }[]> {
  if (count === 0) return [];
  const product = sharp(await readFile(seedAssetPath("/images/products/linen-cushion-front.webp")));
  const { height, width } = await product.metadata();
  const detail = product.clone().extract({
    height: Math.round(height / 2),
    left: Math.round(width / 4),
    top: 0,
    width: Math.round(width / 2),
  });

  return Promise.all([product, detail].slice(0, count).map(async (photo) => ({
    contentBase64: (await photo.webp().toBuffer()).toString("base64"),
  })));
}

/** A customer asks to send one line of a delivered order back, and the shop answers as far as the scenario goes. */
export async function playReturn(
  { customer, order, shop, story, times }: OrderStory,
  scenario: ReturnScenario,
): Promise<void> {
  const requestedAt = new Date(times.delivered.getTime() + scenario.requestedAfterDays * 24 * HOUR);
  const items = await story.req.payload.find({
    collection: "order-items",
    depth: 0,
    overrideAccess: true,
    req: story.req,
    sort: "id",
    where: { order: { equals: order.id, }, },
  });
  const item = requiredSeedValue(items.docs[scenario.line], "the line of a return");
  const photos = await takePhotos(scenario.photos ?? 0);
  const { id } = await story.asCustomer(requestedAt, customer, (req) => returnHandlers.create({
    ...calls.createReturn,
    input: {
      customerId: customer.id,
      description: scenario.description,
      orderId: order.id,
      orderItemId: item.id,
      photos,
      quantity: scenario.quantity,
      reason: scenario.reason,
    },
    req,
  }));

  await answer(story, shop.admin, { id, requestedAt, scenario, });
}

async function answer(
  story: OrderStory["story"],
  admin: OrderStory["shop"]["admin"],
  { id, requestedAt, scenario: { closing, decision } }: { id: number | string; requestedAt: Date; scenario: ReturnScenario },
): Promise<void> {
  if (!decision) return;
  const decidedAt = new Date(requestedAt.getTime() + DECIDED_AFTER_HOURS * HOUR);
  const input = { returnId: id, staffReply: decision.reply, };

  await story.asStaff(decidedAt, admin, (req) => match(decision.type)
    .with("approved", () => returnHandlers.approve({ ...calls.approveReturn, input, req, }))
    .with("rejected", () => returnHandlers.reject({ ...calls.rejectReturn, input, req, }))
    .exhaustive());
  if (!closing) return;
  const closedAt = new Date(requestedAt.getTime() + CLOSED_AFTER_HOURS * HOUR);

  await story.asStaff(closedAt, admin, (req) => returnHandlers.close({
    ...calls.closeReturn,
    input: {
      outcome: closing.outcome,
      returnId: id,
      ...(closing.refund ? { refund: { ...closing.refund, transferredAt: closedAt.toISOString(), }, } : {}),
    },
    req,
  }));
}
