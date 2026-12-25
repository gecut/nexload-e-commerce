import type { Access, CollectionConfig } from "payload";

import { notificationEntity } from "@repo/schema/notifications/notification";

import { hiddenUnlessAdmin, isAdmin, isCustomer, isService, isStaff, nobody } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const notificationStorageAccess: Access = ({ req, }) =>
  isAdmin(req.user) || isService(req.user, "commerce:write");

const readOwnNotification: Access = ({ req, }) => {
  if (isStaff(req.user) || isService(req.user, "commerce:write")) return true;
  if (!isCustomer(req.user)) return false;

  return { customer: { equals: req.user?.id, }, };
};

const fields = payloadFields(notificationEntity).all();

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
  labels: { plural: "اعلان‌های مشتریان", singular: "اعلان", },
  defaultSort: "-createdAt",
  access: {
    create: notificationStorageAccess,
    delete: nobody,
    read: readOwnNotification,
    update: notificationStorageAccess,
  },
  admin: {
    description: "پیام‌هایی که مشتری در حساب خود می‌بیند. خودکار ساخته می‌شوند و کاری لازم ندارند.",
    hidden: hiddenUnlessAdmin,
    useAsTitle: "title",
  },
  fields,
};
