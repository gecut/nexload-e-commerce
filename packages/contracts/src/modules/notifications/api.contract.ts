import { oc } from "@orpc/contract";
import { notificationEntity } from "@repo/schema";
import * as z from "zod";

import { emptyInputSchema, pageInputSchema } from "../../shared/lib/index";
import { notificationProjectionSchema } from "./projection.schema";

export const notificationsApiContract = {
  list: oc.route({ method: "GET", path: "/notifications", })
    .input(pageInputSchema)
    .output(z.object({
      items: z.array(notificationProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  markAllRead: oc.route({ method: "POST", path: "/notifications/read-all", })
    .input(emptyInputSchema)
    .output(z.object({
      updatedCount: z.number().int()
        .nonnegative(),
    })),
  markRead: oc.route({ method: "POST", path: "/notifications/{notificationId}/read", })
    .input(z.object({ notificationId: notificationEntity.idSchema, }))
    .output(notificationProjectionSchema),
  unreadCount: oc.route({ method: "GET", path: "/notifications/unread-count", })
    .input(emptyInputSchema)
    .output(z.object({
      count: z.number().int()
        .nonnegative(),
    })),
};
