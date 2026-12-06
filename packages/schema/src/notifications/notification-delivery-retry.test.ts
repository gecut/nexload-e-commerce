import assert from "node:assert/strict";
import test from "node:test";

import {
  type NotificationDeliveryRetryDecision,
  type NotificationDeliveryRetryInput,
  planNotificationDeliveryRetry,
} from "./notification-delivery-retry";

const CLAIMED_AT = "2026-12-05T10:00:00.000Z";

test("a stale claim that is not yet stale stays unchanged", () => {
  assert.deepEqual(
    planNotificationDeliveryRetry({
      attempts: 1, claimedAt: CLAIMED_AT, failure: "stale-claim", now: "2026-12-05T10:04:59.000Z",
    }),
    { disposition: "unchanged" },
  );
});

test("a stale claim is recorded as uncertain and is not retried", () => {
  assert.deepEqual(
    planNotificationDeliveryRetry({
      attempts: 1, claimedAt: CLAIMED_AT, failure: "stale-claim", now: "2026-12-05T10:05:00.000Z",
    }),
    { disposition: "uncertain", failedAt: "2026-12-05T10:05:00.000Z", status: "uncertain" },
  );
});

test("a failed attempt below the limit is retried", () => {
  assert.deepEqual(
    planNotificationDeliveryRetry({
      attempts: 1, claimedAt: CLAIMED_AT, failure: "attempt-failed", now: "2026-12-05T10:01:00.000Z",
    }),
    { disposition: "retry", nextAttemptAt: "2026-12-05T10:02:00.000Z", status: "pending" },
  );
});

test("callers can name the input and the decision of the plan", () => {
  const input: NotificationDeliveryRetryInput = {
    attempts: 1, claimedAt: CLAIMED_AT, failure: "stale-claim", now: "2026-12-05T10:00:00.000Z",
  };
  const decision: NotificationDeliveryRetryDecision = planNotificationDeliveryRetry(input);

  assert.equal(decision.disposition, "unchanged");
});
