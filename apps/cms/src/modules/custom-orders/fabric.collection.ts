import type { CollectionConfig } from "payload";

import { fabricEntity } from "@repo/schema/custom-orders/fabric";

import { customOrderCatalogTags, revalidator } from "@/modules/integration";
import { adminOnly, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Fabrics: CollectionConfig = {
  slug: "fabrics",
  labels: { plural: "پارچه‌ها", singular: "پارچه" },
  defaultSort: "sortOrder",
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: publicRead,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ["title", "boltLengthCm", "boltPrice", "active", "sortOrder"],
    group: "سفارش اختصاصی",
    listSearchableFields: ["title"],
    useAsTitle: "title",
  },
  fields: payloadFields(fabricEntity).all(),
  hooks: revalidator.hooks("fabrics", {
    isPublic: (doc) => doc.active !== false,
    tags: customOrderCatalogTags,
  }),
};
