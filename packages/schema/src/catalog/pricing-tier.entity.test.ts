import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pricingTierPriceEntity } from "./pricing-tier-price.entity";
import { pricingTierEntity } from "./pricing-tier.entity";

describe(
  "pricing tier entities", () => {
    it(
      "keeps product thresholds intrinsic and defaults new tiers to inactive", () => {
        assert.equal(
          pricingTierEntity.fields.minimumQuantity.schema.safeParse(1).success, true
        );
        assert.equal(
          pricingTierEntity.fields.minimumQuantity.schema.safeParse(0).success, false
        );
        assert.equal(
          pricingTierEntity.fields.maximumQuantity.schema.safeParse(null).success, true
        );
        assert.equal(
          pricingTierEntity.fields.maximumQuantity.schema.safeParse(0).success, false
        );

        const fields = pricingTierEntity.payload.all();
        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "product",
            "minimumQuantity",
            "maximumQuantity",
            "active"
          ]
        );
        const activeField = fields.at(-1);
        assert.equal(
          activeField && "defaultValue" in activeField
            ? activeField.defaultValue
            : undefined, false
        );
      }
    );

    it(
      "stores exact safe integer minor-unit prices per tier and variant", () => {
        assert.equal(
          pricingTierPriceEntity.fields.unitPrice.schema.safeParse(125_000).success, true
        );
        assert.equal(
          pricingTierPriceEntity.fields.unitPrice.schema.safeParse(1.5).success, false
        );
        assert.equal(
          pricingTierPriceEntity.fields.unitPrice.schema.safeParse(Number.MAX_SAFE_INTEGER + 1).success, false
        );
        assert.deepEqual(
          pricingTierPriceEntity.payload.all().map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "pricingTier",
            "variant",
            "unitPrice"
          ]
        );
      }
    );
  }
);
