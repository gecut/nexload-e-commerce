import { reviewEntity, customerEntity as userEntity } from "@repo/schema";
import { z } from "zod";

/** The public rating of a product: the approved-review average and count, `null` without approved reviews. */
export const ratingSummarySchema = z.object({
  average: z.number().min(1)
    .max(5),
  count: z.number().int()
    .positive(),
});

export const reviewProjectionSchema = z.object({
  body: reviewEntity.fields.body.schema,
  id: reviewEntity.idSchema,
  rating: reviewEntity.fields.rating.schema,
  reviewer: z.object({
    displayName: z.string().trim()
      .min(1)
      .nullable(),
    id: userEntity.idSchema,
  }),
  title: reviewEntity.fields.title.schema,
  verifiedPurchase: reviewEntity.fields.verifiedPurchase.schema,
});
