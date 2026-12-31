import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { orderReturnSchema, returnOptionsSchema } from "./projection.schema";

const item = { id: 4, title: "کلاه", variantTitle: "مشکی", };

test("a closed request encodes unchanged", async () => {
  const request = {
    closedAt: "2026-12-27T08:00:00.000Z",
    createdAt: "2026-12-24T08:00:00.000Z",
    decidedAt: "2026-12-25T08:00:00.000Z",
    description: "دوخت باز شده است",
    id: 3,
    item,
    outcome: "کالا عوض شد",
    photoIds: [11, 12],
    quantity: 1,
    reason: "defect" as const,
    staffReply: "کالا را بفرستید",
    status: "closed" as const,
  };

  assert.deepEqual(await z.encodeAsync(orderReturnSchema, request), request);
});

test("a line of the options names a refusal exactly when no unit is returnable", () => {
  const accepts = (line: { refusal: string | null; returnableQuantity: number }) => returnOptionsSchema.safeParse({
    acceptedReasons: ["defect"],
    conditionText: "",
    deadline: null,
    items: [{ ...item, ...line, }],
    refusal: "not-started",
  }).success;

  assert.equal(accepts({ refusal: null, returnableQuantity: 2, }), true);
  assert.equal(accepts({ refusal: "already-requested", returnableQuantity: 0, }), true);
  assert.equal(accepts({ refusal: null, returnableQuantity: 0, }), false);
  assert.equal(accepts({ refusal: "excluded-category", returnableQuantity: 1, }), false);
});

test("the form is never offered without a reason to choose", () => {
  const accepts = (acceptedReasons: string[], refusal: string | null) => returnOptionsSchema.safeParse({
    acceptedReasons,
    conditionText: "",
    deadline: "2026-12-30T20:29:59.999Z",
    items: [{ ...item, refusal: null, returnableQuantity: 1, }],
    refusal,
  }).success;

  assert.equal(accepts([], null), false);
  assert.equal(accepts([], "disabled"), true);
  assert.equal(accepts(["defect"], null), true);
});
