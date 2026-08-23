import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { orderItemEntity } from "./order-item.entity";

describe(
  "order item entity", () => {
    it(
      "defines an immutable pricing source snapshot shape", () => {
        const parsed = orderItemEntity.fields.pricingSnapshot.schema.safeParse({
          source: "tier",
          baseUnitPrice: 1_000,
          effectiveUnitPrice: 900,
          tierId: 7,
          minimumQuantity: 12,
          maximumQuantity: 23,
        });

        assert.equal(
          parsed.success, true
        );
        assert.equal(
          orderItemEntity.fields.pricingSnapshot.schema.safeParse({
            source: "base",
            baseUnitPrice: 1_000,
            effectiveUnitPrice: 1_000,
            tierId: null,
            minimumQuantity: null,
            maximumQuantity: null,
          }).success, true
        );
        assert.equal(
          orderItemEntity.fields.pricingSnapshot.schema.safeParse({
            source: "base",
            baseUnitPrice: 1.5,
            effectiveUnitPrice: 1_000,
            tierId: null,
            minimumQuantity: null,
            maximumQuantity: null,
          }).success, false
        );
        assert.equal(
          orderItemEntity.fields.pricingSnapshot.schema.safeParse({
            baseUnitPrice: 1_000,
            effectiveUnitPrice: 1_000,
            tierId: null,
            minimumQuantity: null,
            maximumQuantity: null,
          }).success, false
        );
        assert.equal(
          orderItemEntity.fields.pricingSnapshot.schema.safeParse({
            source: "tier",
            baseUnitPrice: 1_000,
            effectiveUnitPrice: 900,
            tierId: Number.MAX_SAFE_INTEGER + 1,
            minimumQuantity: 12,
            maximumQuantity: 23,
          }).success, false
        );
      }
    );

    it(
      "keeps pricing fields in a stable compiled order", () => {
        assert.deepEqual(
          orderItemEntity.payload.all().map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "order",
            "product",
            "variant",
            "quantity",
            "unitPrice",
            "lineTotal",
            "pricingTier",
            "pricingSnapshot",
            "productSnapshot"
          ]
        );
      }
    );

    it(
      "keeps stable pricing source values with Persian Admin labels", () => {
        const pricingSnapshot = orderItemEntity.payload.all().find((compiledField) => (
          "name" in compiledField && compiledField.name === "pricingSnapshot"
        ));
        assert.ok(pricingSnapshot?.type === "group");
        const source = pricingSnapshot.fields.find((compiledField) => (
          "name" in compiledField && compiledField.name === "source"
        ));
        assert.ok(source?.type === "select");
        assert.equal(
          source.required, true
        );
        assert.deepEqual(
          source.options, [
            { label: "قیمت پایه", value: "base", },
            { label: "قیمت تعدادی", value: "tier", }
          ]
        );
      }
    );
  }
);
