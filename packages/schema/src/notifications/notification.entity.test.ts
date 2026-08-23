import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  notificationEntity,
  notificationTypeSchema
} from "./notification.entity";

describe(
  "notification entity", () => {
    it(
      "parses customer notification values and keeps a stable field order", () => {
        assert.equal(
          notificationTypeSchema.safeParse("order-shipped").success, true
        );
        assert.equal(
          notificationTypeSchema.safeParse("internal-provider-error").success, false
        );
        assert.equal(
          notificationEntity.fields.metadata.schema.safeParse({ carrier: "post", }).success, true
        );
        assert.equal(
          notificationEntity.fields.metadata.schema.safeParse([]).success, false
        );
        assert.deepEqual(
          notificationEntity.payload.all().map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "customer",
            "order",
            "type",
            "title",
            "body",
            "actionUrl",
            "eventKey",
            "readAt",
            "metadata"
          ]
        );
        const type = notificationEntity.payload.all().find((compiledField) => (
          "name" in compiledField && compiledField.name === "type"
        ));
        assert.ok(type?.type === "select");
        assert.equal(
          type.required, true
        );
      }
    );

    it(
      "uses an empty metadata object as the canonical persistence default", () => {
        const metadata = notificationEntity.payload.all().find((compiledField) => (
          "name" in compiledField && compiledField.name === "metadata"
        ));

        assert.ok(metadata && "defaultValue" in metadata);
        assert.deepEqual(
          metadata.defaultValue, {}
        );
      }
    );
  }
);
