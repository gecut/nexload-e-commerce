import { oc } from "@orpc/contract";
import { productEntity, reviewEntity } from "@repo/schema";
import * as z from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import { ratingSummarySchema, reviewProjectionSchema } from "./projection.schema";

/**
 * The public reviews page input. It matches the cms `reviews.listForProduct`
 * bounds (max 20, default 10), so a valid public request is never rejected by
 * the cms call it forwards to.
 */
const reviewsPageInputSchema = pageInputSchema.extend({
  pageSize: z.coerce.number().int()
    .min(1)
    .max(20)
    .default(10),
});

export const reviewsApiContract = {
  list: oc.route({ method: "GET", path: "/products/{productId}/reviews", })
    .input(reviewsPageInputSchema.extend({ productId: productEntity.idSchema, }))
    .output(z.object({
      items: z.array(reviewProjectionSchema),
      page: z.number().int()
        .positive(),
      rating: ratingSummarySchema.nullable(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  submit: oc.route({ method: "POST", path: "/products/{productId}/reviews", })
    .input(z.object({
      body: reviewEntity.fields.body.schema,
      productId: productEntity.idSchema,
      rating: reviewEntity.fields.rating.schema,
      title: reviewEntity.fields.title.schema.optional(),
    }))
    .output(reviewProjectionSchema),
};
