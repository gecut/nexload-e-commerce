import assert from "node:assert/strict";
import test from "node:test";

import { assertOutboxEventContract } from "./outbox-event.collection";

test("outbox collection accepts contract-backed event creation and updates", () => {
  const originalDoc = {
    payload: { orderId: 1, },
    type: "order.shipped",
  };
  assert.doesNotThrow(() => assertOutboxEventContract(originalDoc));
  assert.doesNotThrow(() => assertOutboxEventContract({}, originalDoc));
});

test("outbox collection rejects unknown and mismatched event payloads", () => {
  assert.throws(
    () => assertOutboxEventContract({ payload: { orderId: 1, }, type: "unknown", }),
    /OUTBOX_EVENT_INVALID/u,
  );
  assert.throws(
    () => assertOutboxEventContract({
      payload: { orderId: 1, },
      type: "payment.verified",
    }),
    /OUTBOX_EVENT_INVALID/u,
  );
  assert.throws(
    () => assertOutboxEventContract({ payload: null, }, {
      payload: { orderId: 1, },
      type: "order.shipped",
    }),
    /OUTBOX_EVENT_INVALID/u,
  );
});

test("outbox collection allows status-only updates of historical invalid events", () => {
  const historical = {
    payload: { legacy: true, },
    type: "legacy.unsupported",
  };
  assert.doesNotThrow(() => assertOutboxEventContract({}, historical, "update"));
  assert.throws(
    () => assertOutboxEventContract({}, undefined, "create"),
    /OUTBOX_EVENT_INVALID/u,
  );
  assert.throws(
    () => assertOutboxEventContract({ type: "order.shipped", }, historical, "update"),
    /OUTBOX_EVENT_INVALID/u,
  );
});
