import { customerEntity } from "@repo/schema";
import { customOrderBounds, customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { customOrderFileEntity } from "@repo/schema/custom-orders/custom-order-file";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import {
  commerceOperationErrors,
  emptyInputSchema,
  pageNumberSchema,
  pageSizeSchema
} from "../../shared/lib/index";
import {
  createCustomOrderInputSchema,
  customOrderCatalogSchema,
  customOrderConflictSchema,
  customOrderDetailSchema,
  customOrderStaffViewSchema,
  customOrderSummarySchema
} from "./custom-order.schema";

const trackingCodeSchema = z.string().trim()
  .min(customOrderBounds.trackingCode.minLength)
  .max(customOrderBounds.trackingCode.maxLength)
  .regex(customOrderBounds.trackingCode.pattern);

/**
 * One artwork file as the API service forwards it to the CMS: the bytes travel base64-encoded in the JSON body.
 * The CMS decodes them and checks the extension and size against the custom-order settings.
 */
const artworkFileSchema = z.object({
  contentBase64: z.base64().min(1),
  filename: z.string().trim()
    .min(1)
    .max(255),
  placementCode: z.string().trim()
    .min(1)
    .max(64),
});

export const customOrdersCmsContract = {
  addAdjustment: operation({
    errors: commerceOperationErrors,
    input: z.object({
      amount: z.number().int()
        .safe()
        .refine((value) => value !== 0, "مبلغ را وارد کنید؛ صفر قبول نیست."),
      customOrderId: customOrderEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(500),
    }),
    output: customOrderSummarySchema,
  }),
  cancel: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customOrderId: customOrderEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(customOrderBounds.cancellationReason.maxLength),
    }),
    output: customOrderSummarySchema,
  }),
  create: operation({
    errors: {
      ...commerceOperationErrors,
      CONFLICT: {
        ...commerceOperationErrors.CONFLICT,
        data: customOrderConflictSchema,
      },
    },
    input: createCustomOrderInputSchema.extend({
      customerId: customerEntity.idSchema,
      files: z.array(artworkFileSchema),
    }),
    output: customOrderSummarySchema,
  }),
  downloadFile: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema.optional(),
      fileId: customOrderFileEntity.idSchema,
    }),
    output: z.object({
      contentBase64: z.base64(),
      filename: z.string().min(1),
      mimeType: z.string().min(1),
    }),
  }),
  getCatalog: operation({
    errors: commerceOperationErrors,
    input: emptyInputSchema,
    output: customOrderCatalogSchema,
  }),
  getForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      customOrderId: customOrderEntity.idSchema,
    }),
    output: customOrderDetailSchema,
  }),
  getStaffView: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customOrderId: customOrderEntity.idSchema,
    }),
    output: customOrderStaffViewSchema,
  }),
  listForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      page: pageNumberSchema,
      pageSize: pageSizeSchema,
    }),
    output: z.object({
      items: z.array(customOrderSummarySchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
  replaceFile: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customOrderId: customOrderEntity.idSchema,
      file: artworkFileSchema,
      fileId: customOrderFileEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(500),
    }),
    output: customOrderSummarySchema,
  }),
  setTrackingCode: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customOrderId: customOrderEntity.idSchema,
      trackingCode: trackingCodeSchema,
    }),
    output: customOrderSummarySchema,
  }),
  transition: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customOrderId: customOrderEntity.idSchema,
      status: z.enum([
        "design-review",
        "in-production",
        "awaiting-balance",
        "ready-to-ship",
        "shipped",
        "delivered"
      ]),
      trackingCode: trackingCodeSchema.optional(),
    }),
    output: customOrderSummarySchema,
  }),
} as const satisfies CMSOperationsTree;
