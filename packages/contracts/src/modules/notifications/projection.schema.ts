import { notificationEntity, notificationRouteKeySchema, notificationTypeSchema, orderEntity } from "@repo/schema";
import * as z from "zod";

import { isoTimestampSchema } from "../../shared/lib/index";

export const notificationProjectionSchema = z.object({
  actionUrl: notificationEntity.fields.actionUrl.schema.nullable(),
  body: notificationEntity.fields.body.schema,
  createdAt: isoTimestampSchema,
  id: notificationEntity.idSchema,
  orderId: orderEntity.idSchema.nullable(),
  readAt: notificationEntity.fields.readAt.schema.nullable(),
  // Null for notifications created before routeKey existed.
  routeKey: notificationRouteKeySchema.nullable(),
  title: notificationEntity.fields.title.schema,
  type: notificationTypeSchema,
});
