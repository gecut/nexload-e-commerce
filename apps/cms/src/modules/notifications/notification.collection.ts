import { notificationEntity } from "@repo/schema/notifications/notification";

import { isAdmin, isCustomer, isService, isStaff } from "../access";

import type { Access, CollectionConfig } from "payload";

const notificationStorageAccess: Access = ({ req, }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");

const readOwnNotification: Access = ({ req, }) => {
  if (isStaff(req.user) || isService(req.user, "commerce:write")) return true;
  if (!isCustomer(req.user)) return false;
  return { customer: { equals: req.user?.id, }, };
};

const fields = notificationEntity.payload.all();
for (const field of fields) {
  if (
    "access" in field
    && "name" in field
    && (field.name === "eventKey" || field.name === "metadata")
  ) {
    field.access = {
      ...field.access,
      read: ({ req, }) => isStaff(req.user)
        || isService(req.user, "commerce:write"),
    };
  }
}

export const Notifications: CollectionConfig = {
  slug: "notifications",
  labels: { plural: "اعلان‌ها", singular: "اعلان", },
  defaultSort: "-createdAt",
  access: {
    create: notificationStorageAccess,
    delete: () => false,
    read: readOwnNotification,
    update: notificationStorageAccess,
  },
  admin: {
    defaultColumns: ["customer", "type", "title", "readAt", "createdAt"],
    group: "فروش و سفارش",
    useAsTitle: "title",
  },
  fields,
};
