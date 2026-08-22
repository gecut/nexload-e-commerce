import assert from "node:assert/strict";
import test from "node:test";

import { PricingTierPrices } from "./pricing-tier-price.collection";
import { PricingTiers } from "./pricing-tier.collection";

function fieldNames(fields: typeof PricingTiers.fields): string[] {
  return fields.flatMap((field) => "name" in field ? [field.name] : []);
}

test("pricing tier collections preserve canonical fields and compound uniqueness", () => {
  assert.equal(PricingTiers.slug, "pricing-tiers");
  assert.deepEqual(fieldNames(PricingTiers.fields), [
    "product",
    "minimumQuantity",
    "maximumQuantity",
    "active",
  ]);
  assert.deepEqual(PricingTiers.indexes, [{
    fields: ["product", "minimumQuantity"],
    unique: true,
  }]);

  assert.equal(PricingTierPrices.slug, "pricing-tier-prices");
  assert.deepEqual(fieldNames(PricingTierPrices.fields), [
    "pricingTier",
    "variant",
    "unitPrice",
  ]);
  assert.deepEqual(PricingTierPrices.indexes, [{
    fields: ["pricingTier", "variant"],
    unique: true,
  }]);
});

test("pricing tiers are retired rather than deleted", async () => {
  const access = PricingTiers.access?.delete;
  assert.equal(typeof access, "function");
  assert.equal(await access!({ req: { user: null, } } as never), false);
});

test("pricing mutations have preflight hooks while database constraints remain authoritative", () => {
  assert.ok(PricingTiers.hooks?.beforeChange?.length);
  assert.ok(PricingTierPrices.hooks?.beforeChange?.length);
  assert.ok(PricingTierPrices.hooks?.beforeDelete?.length);
});
