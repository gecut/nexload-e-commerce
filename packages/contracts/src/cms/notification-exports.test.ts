import assert from "node:assert/strict";
import test from "node:test";

import {
  notificationOutboxEventSchema,
  type NotificationOutboxEvent
} from "../index";

test(
  "exports the notification projector event contract from the package root", () => {
    const event: NotificationOutboxEvent = {
      payload: { orderId: 3, },
      type: "order.processing",
    };

    assert.equal(
      notificationOutboxEventSchema.safeParse(event).success, true
    );
  }
);
