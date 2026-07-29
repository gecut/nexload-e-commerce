import { shippingMethodEntity } from "@repo/schema/checkout/shipping-method";

import { publishedOrStaff, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const ShippingMethods: CollectionConfig = {
  slug: "shipping-methods",
  labels: { plural: "روش‌های ارسال", singular: "روش ارسال", },
  defaultSort: "sortOrder",
  access: {
    create: staffOnly,
    delete: () => false,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "code", "price", "freeAbove", "active"],
    group: "فروش و سفارش",
    listSearchableFields: ["title", "code"],
    useAsTitle: "title",
  },
  fields: shippingMethodEntity.payload.all(),
};
