import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../semantic-fields";

export const reviewEntity = defineEntity({
  name: "Review",
  fields: {
    customer: field.relationship({
      payload: { index: true, },
      relationTo: "customers",
      required: true,
    }),
    product: field.relationship({
      payload: { index: true, },
      relationTo: "products",
      required: true,
    }),
    orderItem: field.relationship({
      payload: { index: true, },
      relationTo: "order-items",
      required: true,
    }),
    verifiedPurchase: field.boolean({
      defaultValue: true,
      payload: { label: "خرید تأییدشده", },
    }),
    rating: field.number({ integer: true, maximum: 5, minimum: 1, required: true, }),
    title: field.text({ maxLength: 120, nullable: true, trim: true, }),
    body: field.textarea({ maxLength: 4_000, required: true, trim: true, }),
    status: field.select({
      defaultValue: "pending",
      payload: { index: true, },
      values: [
        "pending",
        "approved",
        "rejected"
      ] as const,
    }),
    moderatedBy: field.relationship({
      nullable: true,
      payload: { maxDepth: 1, },
      relationTo: "staff",
    }),
    moderatedAt: canonicalJalaliDate(
      "moderatedAt", { nullable: true, }
    ),
  },
});

export const submitReviewInput = reviewEntity.schema(({ pick, }) => pick(
  [
    "customer",
    "product",
    "orderItem",
    "rating",
    "title",
    "body"
  ], {
    optional: [
      "orderItem",
      "title"
    ],
  }
));
