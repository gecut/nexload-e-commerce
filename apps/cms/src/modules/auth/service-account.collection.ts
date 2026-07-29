import { serviceAccountEntity } from "@repo/schema/auth/service-account";

import { adminOnly, isAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const ServiceAccounts: CollectionConfig = {
  slug: "service-accounts",
  auth: {
    disableLocalStrategy: true,
    useAPIKey: true,
  },
  labels: { plural: "حساب‌های سرویس", singular: "حساب سرویس", },
  access: {
    admin: ({ req }) => isAdmin(req.user),
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ["name", "identifier", "active", "updatedAt"],
    group: "مدیریت",
    hidden: ({ user }) => !isAdmin(user),
    useAsTitle: "name",
  },
  fields: serviceAccountEntity.payload.all(),
};
