import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import {
  classifyOutboxDelivery,
  createInvalidationHeaders,
} from "./outbox-delivery.task";
import { cmsEnv } from "../lib/env";

test("outbox signature binds timestamp, nonce, and exact body", () => {
  const body = '{"entity":"product","action":"updated"}';
  const headers = createInvalidationHeaders(body, "123", "nonce");
  const expected = createHmac("sha256", cmsEnv.webRevalidationSecret)
    .update(`123.nonce.${body}`)
    .digest("base64url");

  assert.equal(headers["x-invalidation-signature"], expected);
  assert.equal(headers["x-invalidation-timestamp"], "123");
  assert.equal(headers["x-invalidation-nonce"], "nonce");
});

test("outbox delivery classification follows the shared event contract", () => {
  assert.equal(classifyOutboxDelivery(
    "order.processing", { orderId: 1, }
  ).kind, "internal");
  assert.equal(classifyOutboxDelivery(
    "payment.late-confirmed", { orderId: 1, paymentId: 2, }
  ).kind, "internal");
  assert.equal(classifyOutboxDelivery("cache.invalidate", {
    action: "updated",
    affectedParents: [],
    entity: "product",
    id: "1",
  }).kind, "cache-invalidation");
  assert.equal(classifyOutboxDelivery(
    "unknown.event", { orderId: 1, }
  ).kind, "invalid");
});
