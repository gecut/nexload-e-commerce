import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { discountCategoryEntity } from "./discount-category.entity";
import { discountProductEntity } from "./discount-product.entity";
import { discountEntity } from "./discount.entity";

describe(
  "discount entities", () => {
    it(
      "stores an intrinsic scope and defaults new discounts to inactive", () => {
        assert.equal(
          discountEntity.fields.scope.schema.safeParse("all").success, true
        );
        assert.equal(
          discountEntity.fields.scope.schema.safeParse("brands").success, false
        );
        assert.equal(
          discountEntity.fields.scope.schema.safeParse(undefined).success, false
        );

        const fields = discountEntity.payload.all();
        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "code",
            "kind",
            "fixedAmount",
            "basisPoints",
            "minSubtotal",
            "maxDiscount",
            "startsAt",
            "endsAt",
            "usageLimit",
            "perCustomerLimit",
            "scope",
            "active"
          ]
        );
        const scopeField = fields.find((field) => "name" in field && field.name === "scope");
        const activeField = fields.find((field) => "name" in field && field.name === "active");
        assert(scopeField && "defaultValue" in scopeField);
        assert(activeField && "defaultValue" in activeField);
        assert.equal(
          scopeField.defaultValue, "all"
        );
        assert.equal(
          "required" in scopeField ? scopeField.required : undefined, true
        );
        assert.equal(
          activeField.defaultValue, false
        );
      }
    );

    it(
      "exports canonical product and category junction entities", () => {
        assert.equal(
          discountProductEntity.fields.discount.schema.safeParse(1).success, true
        );
        assert.equal(
          discountProductEntity.fields.product.schema.safeParse({ id: 1, }).success, false
        );
        assert.equal(
          discountCategoryEntity.fields.category.schema.safeParse(2).success, true
        );
        assert.deepEqual(
          discountProductEntity.payload.all().map((field) => ("name" in field ? field.name : field.type)), [
            "discount",
            "product"
          ]
        );
        assert.deepEqual(
          discountCategoryEntity.payload.all().map((field) => ("name" in field ? field.name : field.type)), [
            "discount",
            "category"
          ]
        );
      }
    );
  }
);
