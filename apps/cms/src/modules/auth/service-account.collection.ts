import type { CollectionConfig } from "payload";

import { serviceAccountEntity } from "@repo/schema/auth/service-account";

import { adminOnly, hiddenUnlessAdmin, isAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ServiceAccounts: CollectionConfig = {
  slug: "service-accounts",
  auth: {
    disableLocalStrategy: true,
    useAPIKey: true,
  },
  labels: { plural: "حساب‌های اتصال فنی", singular: "حساب اتصال فنی", },
  access: {
    admin: ({ req }) => isAdmin(req.user),
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  admin: {
    description:
      "حساب‌هایی که بخش‌های سایت با آن‌ها به هم وصل می‌شوند. بدون هماهنگی با مسئول فنی سایت تغییر ندهید.",
    hidden: hiddenUnlessAdmin,
    useAsTitle: "name",
  },
  fields: [
    ...payloadFields(serviceAccountEntity).all(),
    // Payload's own field, which has no label and no key for one. Payload merges this entry into it.
    {
      name: "hasAPIKey",
      type: "checkbox",
      admin: { disableBulkEdit: true, hidden: true },
      label: "کلید اتصال ثبت شده است",
      virtual: true,
    },
  ],
};
