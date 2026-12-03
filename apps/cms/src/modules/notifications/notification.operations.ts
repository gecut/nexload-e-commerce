import { type cmsOperations } from "@repo/contracts/cms";
import { notificationTypeSchema } from "@repo/schema";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { Notification } from "../../generated/payload-types";

import { hasValidCustomerAssertion } from "../customer-assertion";

type NotificationHandlers = CMSOperationHandlers<typeof cmsOperations>["notifications"];

function relationId(value: number | { id: number } | null | undefined): number | null {
  if (value === null || value === undefined) return null;

  return typeof value === "number" ? value : value.id;
}

export function toNotificationProjection(notification: Notification) {
  return {
    actionUrl: notification.actionUrl ?? null,
    body: notification.body,
    createdAt: notification.createdAt,
    id: notification.id,
    orderId: relationId(notification.order),
    readAt: notification.readAt ?? null,
    title: notification.title,
    type: notificationTypeSchema.parse(notification.type),
  };
}

export const notificationHandlers: NotificationHandlers = {
  async listForCustomer({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const result = await req.payload.find({
      collection: "notifications",
      depth: 0,
      limit: input.pageSize,
      overrideAccess: false,
      page: input.page,
      req,
      sort: "-createdAt",
      user: req.user,
      where: { customer: { equals: input.customerId, }, },
    });

    return {
      items: result.docs.map(toNotificationProjection),
      page: result.page ?? input.page,
      pageSize: result.limit,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async markAllRead({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const result = await req.payload.update({
      collection: "notifications",
      data: { readAt: new Date().toISOString(), },
      depth: 0,
      overrideAccess: false,
      req,
      user: req.user,
      where: {
        and: [
          { customer: { equals: input.customerId, }, },
          { readAt: { exists: false, }, }
        ],
      },
    });

    return { updatedCount: result.docs.length, };
  },

  async markRead({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const notification = await req.payload.findByID({
      collection: "notifications",
      depth: 0,
      id: input.notificationId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    if (relationId(notification.customer) !== Number(input.customerId)) {
      throw errors.FORBIDDEN();
    }
    if (notification.readAt) return toNotificationProjection(notification);
    const updated = await req.payload.update({
      collection: "notifications",
      data: { readAt: new Date().toISOString(), },
      depth: 0,
      id: notification.id,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return toNotificationProjection(updated);
  },

  async unreadCount({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const result = await req.payload.count({
      collection: "notifications",
      overrideAccess: false,
      req,
      user: req.user,
      where: {
        and: [
          { customer: { equals: input.customerId, }, },
          { readAt: { exists: false, }, }
        ],
      },
    });

    return { count: result.totalDocs, };
  },
};
