import { customerEntity, orderEntity, orderReturnBounds, orderReturnEntity, returnPhotoEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, moneyAmountSchema } from "../../shared/lib/index";
import {
  orderReturnSchema,
  returnOptionsSchema,
  returnRequestInputSchema,
  staffReturnViewSchema
} from "./projection.schema";

const decisionInputSchema = z.object({
  returnId: orderReturnEntity.idSchema,
  /** The customer reads it on the order page. */
  staffReply: z.string().trim()
    .min(orderReturnBounds.staffReply.minLength)
    .max(orderReturnBounds.staffReply.maxLength),
});

/** The stored photo; the bytes travel base64-encoded in the JSON body. */
const photoContentSchema = z.object({
  contentBase64: z.base64().min(1),
  mimeType: z.string().min(1),
});

export const returnsCmsContract = {
  approve: operation({
    errors: commerceOperationErrors,
    input: decisionInputSchema,
    output: orderReturnSchema,
  }),
  close: operation({
    errors: commerceOperationErrors,
    input: z.object({
      outcome: z.string().trim()
        .min(orderReturnBounds.outcome.minLength)
        .max(orderReturnBounds.outcome.maxLength),
      /** A refund that was already transferred to the customer; absent when no money went back. */
      refund: z.object({
        amount: moneyAmountSchema.positive(),
        reference: z.string().trim()
          .min(1)
          .max(100),
        transferredAt: z.iso.datetime(),
      }).optional(),
      returnId: orderReturnEntity.idSchema,
    }),
    output: orderReturnSchema,
  }),
  create: operation({
    errors: commerceOperationErrors,
    input: returnRequestInputSchema.extend({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
      /** The bytes travel base64-encoded in the JSON body. The CMS decodes them and stores a new WebP image. */
      photos: z.array(z.object({ contentBase64: z.base64().min(1), })).max(orderReturnBounds.photos),
    }),
    output: orderReturnSchema,
  }),
  /** Only the customer of the order reads the photo; for anyone else it does not exist. */
  downloadPhoto: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      photoId: returnPhotoEntity.idSchema,
    }),
    output: photoContentSchema,
  }),
  downloadStaffPhoto: operation({
    errors: commerceOperationErrors,
    input: z.object({ photoId: returnPhotoEntity.idSchema, }),
    output: photoContentSchema,
  }),
  getStaffView: operation({
    errors: commerceOperationErrors,
    input: z.object({ returnId: orderReturnEntity.idSchema, }),
    output: staffReturnViewSchema,
  }),
  options: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
    }),
    output: returnOptionsSchema,
  }),
  reject: operation({
    errors: commerceOperationErrors,
    input: decisionInputSchema,
    output: orderReturnSchema,
  }),
} as const satisfies CMSOperationsTree;
