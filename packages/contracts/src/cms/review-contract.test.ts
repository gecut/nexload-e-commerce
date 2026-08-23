import assert from "node:assert/strict";
import test from "node:test";

import { cmsOperations, reviewProjectionSchema } from "./index";

test(
  "accepts only customer-authored fields when submitting a review", () => {
    const inputSchema = cmsOperations.reviews.submit.input;

    assert.equal(
      inputSchema.safeParse({
        body: "کیفیت خوبی دارد.",
        customer: 12,
        moderatedBy: 4,
        orderItem: 99,
        product: 8,
        rating: 5,
        status: "approved",
        title: "پیشنهاد می‌کنم",
        verifiedPurchase: false,
      }).success, false
    );
    assert.deepEqual(
      inputSchema.parse({
        body: "کیفیت خوبی دارد.",
        customer: 12,
        product: 8,
        rating: 5,
        title: "پیشنهاد می‌کنم",
      }), {
        body: "کیفیت خوبی دارد.",
        customer: 12,
        product: 8,
        rating: 5,
        title: "پیشنهاد می‌کنم",
      }
    );
  }
);

test(
  "exposes verified purchase state in the public review projection", () => {
    assert.deepEqual(
      reviewProjectionSchema.parse({
        body: "کیفیت خوبی دارد.",
        id: 3,
        rating: 5,
        reviewer: { displayName: "مریم", id: 12, },
        title: "پیشنهاد می‌کنم",
        verifiedPurchase: true,
      }), {
        body: "کیفیت خوبی دارد.",
        id: 3,
        rating: 5,
        reviewer: { displayName: "مریم", id: 12, },
        title: "پیشنهاد می‌کنم",
        verifiedPurchase: true,
      }
    );
  }
);
