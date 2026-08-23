import assert from "node:assert/strict";
import test from "node:test";

import {
  notificationOutboxEventSchema,
  outboxEventSchema
} from "./index";

test(
  "parses every outbox event emitted by current commerce flows", () => {
    const events = [
      {
        payload: {
          action: "updated",
          affectedParents: ["category-1"],
          entity: "product",
          id: "42",
          slug: "sample-product",
        },
        type: "cache.invalidate",
      },
      { payload: { orderId: 1, }, type: "order.placed", },
      { payload: { orderId: 1, }, type: "order.processing", },
      { payload: { orderId: 1, }, type: "order.shipped", },
      { payload: { orderId: 1, }, type: "order.delivered", },
      { payload: { orderId: 1, }, type: "order.cancelled", },
      { payload: { orderId: 1, }, type: "order.expired", },
      {
        payload: { orderId: 1, paymentId: 2, succeeded: true, },
        type: "payment.verified",
      },
      {
        payload: { orderId: 1, paymentId: 2, },
        type: "payment.late-confirmed",
      }
    ] as const;

    for (const event of events) {
      assert.equal(
        outboxEventSchema.safeParse(event).success, true
      );
    }
  }
);

test(
  "rejects a payload that does not match its event type", () => {
    const result = outboxEventSchema.safeParse({
      payload: { orderId: 1, },
      type: "payment.verified",
    });

    assert.equal(
      result.success, false
    );
  }
);

test(
  "exposes the exact commerce event subset consumed by the notification projector", () => {
    assert.equal(
      notificationOutboxEventSchema.safeParse({
        payload: { orderId: 1, },
        type: "order.shipped",
      }).success, true
    );
    assert.equal(
      notificationOutboxEventSchema.safeParse({
        payload: {
          action: "updated",
          entity: "product",
        },
        type: "cache.invalidate",
      }).success, false
    );
  }
);
