import type { CollectionConfig } from "payload";

import { orderEntity } from "@repo/schema/orders/order";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerOrPrivileged, serviceOrAdmin } from "../access";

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
  fields: payloadFields(orderEntity).all(),
  indexes: [{ fields: ["customer", "idempotencyKey"], unique: true }],
};
