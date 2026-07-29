import { reviewEntity } from "@repo/schema/reviews/review";

import { publishedOrStaff, serviceOrAdmin, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const Reviews: CollectionConfig = {
  slug: "reviews",
  labels: { plural: "دیدگاه‌ها", singular: "دیدگاه", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: publishedOrStaff("status", "approved"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["product", "customer", "rating", "status", "createdAt"],
    group: "فروش و سفارش",
    useAsTitle: "title",
  },
  fields: reviewEntity.payload.all(),
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
