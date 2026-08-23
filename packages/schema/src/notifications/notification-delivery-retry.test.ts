import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY,
  notificationDeliveryRetryPolicySchema,
  planNotificationDeliveryRetry
} from "./notification-delivery-retry";

const policy = {
  initialDelayMs: 1_000,
  maxAttempts: 4,
  maxDelayMs: 2_500,
  staleClaimAfterMs: 30_000,
};
const now = "2026-08-23T12:00:00.000Z";

describe(
  "notification delivery retry policy", () => {
    it(
      "exposes an immutable default policy", () => {
        assert.equal(
          Object.isFrozen(DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY), true
        );
      }
    );

    it(
      "schedules deterministic capped exponential backoff", () => {
        assert.deepEqual(
          planNotificationDeliveryRetry({
            attempts: 1,
            claimedAt: now,
            failure: "attempt-failed",
            now,
            policy,
          }), {
            disposition: "retry",
            nextAttemptAt: "2026-08-23T12:00:01.000Z",
            status: "pending",
          }
        );
        assert.deepEqual(
          planNotificationDeliveryRetry({
            attempts: 3,
            claimedAt: now,
            failure: "attempt-failed",
            now,
            policy,
          }), {
            disposition: "retry",
            nextAttemptAt: "2026-08-23T12:00:02.500Z",
            status: "pending",
          }
        );
      }
    );

    it(
      "leaves an active processing claim unchanged before the stale boundary", () => {
        assert.deepEqual(
          planNotificationDeliveryRetry({
            attempts: 1,
            claimedAt: "2026-08-23T11:59:30.001Z",
            failure: "stale-claim",
            now,
            policy,
          }), { disposition: "unchanged", }
        );
      }
    );

    it(
      "recovers a claim exactly at the stale boundary using the same backoff policy", () => {
        assert.deepEqual(
          planNotificationDeliveryRetry({
            attempts: 2,
            claimedAt: "2026-08-23T11:59:30.000Z",
            failure: "stale-claim",
            now,
            policy,
          }), {
            disposition: "retry",
            nextAttemptAt: "2026-08-23T12:00:02.000Z",
            status: "pending",
          }
        );
      }
    );

    it(
      "terminates once the maximum claimed attempt has failed", () => {
        assert.deepEqual(
          planNotificationDeliveryRetry({
            attempts: 4,
            claimedAt: now,
            failure: "attempt-failed",
            now,
            policy,
          }), {
            disposition: "terminal-failure",
            failedAt: now,
            status: "failed",
          }
        );
      }
    );

    it(
      "rejects unsafe or internally inconsistent policy values", () => {
        assert.equal(
          notificationDeliveryRetryPolicySchema.safeParse({
            ...policy,
            maxDelayMs: 999,
          }).success, false
        );
        assert.throws(() => planNotificationDeliveryRetry({
          attempts: 0,
          claimedAt: now,
          failure: "attempt-failed",
          now,
          policy,
        }));
      }
    );
  }
);
