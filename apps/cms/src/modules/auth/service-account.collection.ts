import type { CollectionConfig } from "payload";

import { serviceAccountEntity } from "@repo/schema/auth/service-account";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly, hiddenUnlessAdmin, isAdmin } from "../../shared/lib/principal.access";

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
    hidden: hiddenUnlessAdmin,
    useAsTitle: "name",
  },
  fields: payloadFields(serviceAccountEntity).all(),
};
