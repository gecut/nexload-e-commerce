import type { Access, CollectionConfig } from "payload";

import { notificationDeliveryEntity } from "@repo/schema/notifications/notification-delivery";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { isAdmin, isService, nobody } from "../../shared/lib/principal.access";

const notificationDeliveryAccess: Access = ({ req, }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");

export const NotificationDeliveries: CollectionConfig = {
  slug: "notification-deliveries",
  labels: { plural: "ارسال‌های اعلان", singular: "ارسال اعلان", },
  defaultSort: "-createdAt",
  access: {
    create: notificationDeliveryAccess,
    delete: nobody,
    read: notificationDeliveryAccess,
    update: notificationDeliveryAccess,
  },
  admin: {
    defaultColumns: [
      "notification",
      "channel",
      "status",
      "attempts",
      "nextAttemptAt",
      "createdAt"
    ],
    group: "فروش و سفارش",
    hidden: true,
  },
  fields: payloadFields(notificationDeliveryEntity).all(),
};
