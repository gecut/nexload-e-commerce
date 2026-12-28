import type { CollectionConfig } from "payload";

import { stockAlertEntity } from "@repo/schema/stock-alerts/stock-alert";

import { nobody, ownerOrPrivileged } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/** The operations and the job of this module write the rows, with `overrideAccess: true`. */
export const StockAlerts: CollectionConfig = {
  slug: "stock-alerts",
  labels: { plural: "خبرهای موجودشدن", singular: "خبر موجودشدن", },
  access: {
    create: nobody,
    delete: nobody,
    read: ownerOrPrivileged("customer"),
    update: nobody,
  },
  admin: { description: "مشتری‌هایی که می‌خواهند از موجودشدن یک مدل باخبر شوند.", hidden: true, },
  fields: payloadFields(stockAlertEntity).all(),
  indexes: [{ fields: ["customer", "variant"], unique: true }],
};
