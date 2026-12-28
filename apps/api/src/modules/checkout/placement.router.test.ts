import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cmsError, cookieFor, errorBody, mockCms, send } from "../../../test/rpc-harness";

const cms = mockCms("checkout.placeOrder");

const summary = {
  availableActions: ["pay"],
  createdAt: "2026-12-27T10:00:00.000Z",
  finalAmount: 550_000,
  id: 41,
  number: "NX-00001001",
  status: "pending-payment",
};

function placement () {
  return { addressId: 1, expectedTotal: 550_000, idempotencyKey: randomUUID(), shippingMethodId: 2, };
}

beforeEach(() => {
  cms.reset();
  captureLogs("api");
});

test("the total the customer saw reaches the CMS with the order", async () => {
  const input = placement();

  cms.stub("checkout.placeOrder", async () => summary);
  const response = await send("POST", "/checkout/orders", { cookie: cookieFor(1_101), json: input, });

  assert.equal(response.status, 200);
  assert.deepEqual(cms.calls, [{ input: { customerId: 1_101, ...input, }, operation: "checkout.placeOrder", }]);
});

test("an order without the total the customer saw is refused before the CMS", async () => {
  const { expectedTotal: _expectedTotal, ...input } = placement();
  const response = await send("POST", "/checkout/orders", { cookie: cookieFor(1_101), json: input, });

  assert.equal(response.status, 400);
  assert.deepEqual(cms.calls, []);
});

test("a total that changed answers PRICE_CHANGED", async () => {
  cms.stub("checkout.placeOrder", async () => { throw cmsError("PRICE_CHANGED", 409); });
  const response = await send("POST", "/checkout/orders", { cookie: cookieFor(1_101), json: placement(), });

  assert.equal(response.status, 409);
  assert.equal((await errorBody(response)).code, "PRICE_CHANGED");
});
