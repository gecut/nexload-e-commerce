import { productEntity, reviewEntity, submitReviewInput } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema } from "../../shared/lib/index";
import { ratingSummarySchema, reviewProjectionSchema } from "./projection.schema";

export const reviewsCmsContract = {
  listForProduct: operation({
    input: z.object({
      page: pageNumberSchema,
      pageSize: z.number().int()
        .min(1)
        .max(20)
        .default(10),
      productId: productEntity.idSchema,
    }),
    output: z.object({
      items: z.array(reviewProjectionSchema),
      page: z.number().int()
        .positive(),
      rating: ratingSummarySchema.nullable(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
  moderate: operation({
    errors: commerceOperationErrors,
    input: z.object({
      reviewId: reviewEntity.idSchema,
      status: z.enum([
        "approved",
        "rejected"
      ]),
    }),
    output: z.object({
      reviewId: reviewEntity.idSchema,
      status: z.enum([
        "approved",
        "rejected"
      ]),
    }),
  }),
  submit: operation({
    errors: commerceOperationErrors,
    input: submitReviewInput,
    output: reviewProjectionSchema,
  }),
} as const satisfies CMSOperationsTree;
