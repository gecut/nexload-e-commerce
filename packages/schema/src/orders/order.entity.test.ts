import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { orderEntity } from "./order.entity";

describe(
  "order entity", () => {
    it(
      "exposes a nullable canonical stock release timestamp", () => {
        const schema = orderEntity.fields.stockReleasedAt.schema;

        assert.equal(
          schema.safeParse(null).success, true
        );
        assert.equal(
          schema.safeParse("2026-08-22T10:00:00.000Z").success, true
        );
        assert.equal(
          schema.safeParse("1405/05/31").success, false
        );
      }
    );

    it(
      "keeps the compiled field order stable", () => {
        const fieldNames = orderEntity.payload.all().map((field) => (
          "name" in field ? field.name : field.type
        ));

        assert.deepEqual(
          fieldNames, [
            "customer",
            "number",
            "idempotencyKey",
            "paymentDeadline",
            "stockReleasedAt",
            "status",
            "subtotal",
            "shippingAmount",
            "discountAmount",
            "finalAmount",
            "customerSnapshot",
            "shippingAddressSnapshot",
            "shippingMethodSnapshot",
            "discountSnapshot",
            "items",
            "events",
            "payment"
          ]
        );
      }
    );

    it(
      "captures discount eligibility scope and subtotal in the immutable snapshot", () => {
        const parsed = orderEntity.fields.discountSnapshot.schema.parse({
          amount: 2_000,
          code: "summer",
          eligibleSubtotal: 10_000,
          kind: "percentage",
          scope: "products",
          value: 2_000,
        });

        assert.deepEqual(
          parsed, {
            amount: 2_000,
            code: "summer",
            eligibleSubtotal: 10_000,
            kind: "percentage",
            scope: "products",
            value: 2_000,
          }
        );
      }
    );
  }
);
