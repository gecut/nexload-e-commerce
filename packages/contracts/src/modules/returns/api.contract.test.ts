import assert from "node:assert/strict";
import test from "node:test";

import { orderReturnBounds } from "@repo/schema/returns/labels";

import { returnsApiContract } from "./api.contract";
import { returnsCmsContract } from "./cms.contract";

const request = { description: "  دوخت باز شده است ", orderItemId: 4, quantity: 1, reason: "defect", };
const photo = (size = 3) => new File([new Uint8Array(size)], "photo.jpg", { type: "image/jpeg", });

function parseCreate(input: { photos?: File[]; request?: object }) {
  const schema = returnsApiContract.create["~orpc"].inputSchema;

  assert.ok(schema);

  return schema.safeParse({ orderId: "7", ...input, request: JSON.stringify({ ...request, ...input.request, }), });
}

test("a request without photos is accepted, and its explanation is trimmed", () => {
  const parsed = parseCreate({});

  assert.ok(parsed.success);
  assert.deepEqual(parsed.data.photos, []);
  assert.equal(parsed.data.request.description, "دوخت باز شده است");
});

test("a request without an explanation, a whole unit or a known reason is refused", () => {
  for (const wrong of [{ description: " ", }, { quantity: 0, }, { quantity: 1.5, }, { reason: "lost", }]) {
    assert.equal(parseCreate({ request: wrong, }).success, false, JSON.stringify(wrong));
  }
});

test("a request takes at most three photos of at most 5 MB", () => {
  assert.equal(parseCreate({ photos: [photo(), photo(), photo()], }).success, true);
  assert.equal(parseCreate({ photos: [photo(), photo(), photo(), photo()], }).success, false);
  assert.equal(parseCreate({ photos: [photo(orderReturnBounds.photoBytes)], }).success, true);
  assert.equal(parseCreate({ photos: [photo(orderReturnBounds.photoBytes + 1)], }).success, false);
  assert.equal(parseCreate({ photos: [photo(0)], }).success, false);
});

test("closing a request records a refund only when it names the amount, the date and the tracking number", () => {
  const accepts = (refund?: object) => (
    returnsCmsContract.close.input.safeParse({ outcome: "کالا عوض شد", refund, returnId: 3, }).success
  );
  const refund = { amount: 300_000, reference: "TR-1", transferredAt: "2026-12-26T00:00:00.000Z", };

  assert.equal(accepts(), true);
  assert.equal(accepts(refund), true);
  assert.equal(accepts({ ...refund, amount: 0, }), false);
  assert.equal(accepts({ ...refund, reference: " ", }), false);
  assert.equal(accepts({ amount: 300_000, }), false);
});
