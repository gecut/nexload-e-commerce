import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "./index";

test(
  "keeps review ownership and moderation fields out of public submit input", () => {
    const inputSchema = apiContract.reviews.submit["~orpc"].inputSchema;

    assert.ok(inputSchema);
    assert.deepEqual(
      inputSchema.parse({
        body: "کیفیت خوبی دارد.",
        customer: 12,
        orderItem: 99,
        productId: 8,
        rating: 5,
        status: "approved",
        title: "پیشنهاد می‌کنم",
        verifiedPurchase: false,
      }), {
        body: "کیفیت خوبی دارد.",
        productId: 8,
        rating: 5,
        title: "پیشنهاد می‌کنم",
      }
    );
  }
);

test(
  "allows a review to omit its optional title", () => {
    const inputSchema = apiContract.reviews.submit["~orpc"].inputSchema;

    assert.ok(inputSchema);
    assert.deepEqual(
      inputSchema.parse({
        body: "کیفیت خوبی دارد.",
        productId: 8,
        rating: 5,
      }), {
        body: "کیفیت خوبی دارد.",
        productId: 8,
        rating: 5,
      }
    );
  }
);

test(
  "declares forbidden and conflict errors for review submission", () => {
    const errorMap = apiContract.reviews.submit["~orpc"].errorMap;

    assert.equal(
      "FORBIDDEN" in errorMap, true
    );
    assert.equal(
      "CONFLICT" in errorMap, true
    );
  }
);
