import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { reviewEntity, submitReviewInput } from "./review.entity";

const validSubmission = {
  customer: 1,
  product: 2,
  rating: 5,
  title: "کیفیت خوب",
  body: "از خرید این محصول راضی هستم.",
};

describe(
  "review entity", () => {
    it(
      "keeps the purchase evidence required in canonical persistence", () => {
        const fields = reviewEntity.payload.all();

        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "customer",
            "product",
            "orderItem",
            "verifiedPurchase",
            "rating",
            "title",
            "body",
            "status",
            "moderatedBy",
            "moderatedAt"
          ]
        );

        const orderItem = fields.find((compiledField) => (
          "name" in compiledField && compiledField.name === "orderItem"
        ));
        assert.ok(orderItem?.type === "relationship");
        assert.equal(
          orderItem.required, true
        );
        assert.equal(
          reviewEntity.fields.orderItem.schema.safeParse(3).success, true
        );
        assert.equal(
          reviewEntity.fields.orderItem.schema.safeParse({ id: 3, }).success, false
        );
      }
    );

    it(
      "accepts only customer-owned review submission values", () => {
        assert.deepEqual(
          submitReviewInput.parse(validSubmission), validSubmission
        );

        for (const serverOwned of [
          { orderItem: 3, },
          { verifiedPurchase: false, },
          { status: "approved", },
          { moderatedBy: 4, }
        ]) {
          assert.equal(
            submitReviewInput.safeParse({
              ...validSubmission,
              ...serverOwned,
            }).success, false
          );
        }
      }
    );
  }
);
