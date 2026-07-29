import { orderEntity } from "@repo/schema/orders/order";

import { ownerOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { plural: "سفارش‌ها", singular: "سفارش", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: ownerOrPrivileged("customer"),
    update: serviceOrAdmin,
  },
  admin: {
    defaultColumns: ["number", "customer", "status", "finalAmount", "createdAt"],
    group: "فروش و سفارش",
    listSearchableFields: ["number"],
    useAsTitle: "number",
  },
  fields: orderEntity.payload.all(),
  indexes: [{ fields: ["customer", "idempotencyKey"], unique: true }],
};
