import assert from "node:assert/strict";
import test from "node:test";

import { z } from "zod";

import { apiContract } from "./index";

test(
  "exposes product pricing tiers through the public product detail contract", () => {
    const outputSchema = apiContract.catalog.detail["~orpc"].outputSchema;

    assert.equal(
      outputSchema instanceof z.ZodObject, true
    );
    if (!(outputSchema instanceof z.ZodObject)) return;
    assert.equal(
      "pricingTiers" in outputSchema.shape, true
    );
  }
);
