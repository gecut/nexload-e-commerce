import { customerEntity, notificationEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import { notificationProjectionSchema } from "./projection.schema";

export const notificationsCmsContract = {
  listForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, page: pageNumberSchema, pageSize: pageSizeSchema, }),
    output: z.object({
      items: z.array(notificationProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
  markAllRead: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.object({
      updatedCount: z.number().int()
        .nonnegative(),
    }),
  }),
  markRead: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      notificationId: notificationEntity.idSchema,
    }),
    output: notificationProjectionSchema,
  }),
  unreadCount: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.object({
      count: z.number().int()
        .nonnegative(),
    }),
  }),
} as const satisfies CMSOperationsTree;
