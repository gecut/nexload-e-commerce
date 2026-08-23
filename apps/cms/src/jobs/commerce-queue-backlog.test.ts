import assert from "node:assert/strict";
import test from "node:test";

import { commerceQueueBacklogLog } from "./commerce-queue-backlog";

test("commerce backlog log records only aggregate queue counts", () => {
  assert.deepEqual(commerceQueueBacklogLog("before-sms-delivery", {
    notificationDeliveryFailed: 2,
    notificationDeliveryPending: 3,
    outboxFailed: 5,
    outboxPending: 7,
  }), {
    commerceQueueBacklog: {
      notificationDeliveryFailed: 2,
      notificationDeliveryPending: 3,
      outboxFailed: 5,
      outboxPending: 7,
    },
    msg: "Commerce queue backlog snapshot",
    stage: "before-sms-delivery",
  });
});
