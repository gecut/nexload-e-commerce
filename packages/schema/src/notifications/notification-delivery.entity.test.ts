import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  notificationDeliveryEntity,
  notificationDeliveryStatusSchema
} from "./notification-delivery.entity";

describe(
  "notification delivery entity", () => {
    it(
      "defines SMS delivery state with safe intrinsic values", () => {
        assert.equal(
          notificationDeliveryStatusSchema.safeParse("pending").success, true
        );
        assert.equal(
          notificationDeliveryStatusSchema.safeParse("retrying").success, false
        );
        assert.equal(
          notificationDeliveryEntity.fields.recipient.schema.safeParse("09121234567").success, true
        );
        assert.equal(
          notificationDeliveryEntity.fields.attempts.schema.safeParse(-1).success, false
        );
        assert.equal(
          notificationDeliveryEntity.fields.attempts.schema.safeParse(1.5).success, false
        );
      }
    );

    it(
      "keeps claim, retry, provider, and terminal fields in a stable order", () => {
        const fields = notificationDeliveryEntity.payload.all();
        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "notification",
            "channel",
            "recipient",
            "provider",
            "status",
            "idempotencyKey",
            "attempts",
            "claimedAt",
            "claimedBy",
            "nextAttemptAt",
            "providerReference",
            "lastError",
            "sentAt",
            "failedAt"
          ]
        );
        for (const name of [
          "channel",
          "status",
          "attempts"
        ]) {
          const compiledField = fields.find((field) => (
            "name" in field && field.name === name
          ));
          assert.ok(compiledField && "required" in compiledField);
          assert.equal(
            compiledField.required, true
          );
        }
        const nextAttemptAt = fields.find((field) => (
          "name" in field && field.name === "nextAttemptAt"
        ));
        assert.ok(nextAttemptAt && "required" in nextAttemptAt);
        assert.notEqual(
          nextAttemptAt.required, true
        );
      }
    );
  }
);
