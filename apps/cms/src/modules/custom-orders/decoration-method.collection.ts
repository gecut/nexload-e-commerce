import type { CollectionConfig } from "payload";

import { decorationMethodEntity } from "@repo/schema/custom-orders/decoration-method";

import { customOrderCatalogTags, revalidator } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const DecorationMethods: CollectionConfig = {
  slug: "decoration-methods",
  labels: { plural: "روش‌های چاپ و گلدوزی", singular: "روش چاپ و گلدوزی" },
  defaultSort: "sortOrder",
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: publicRead,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ["title", "unitPrice", "active", "sortOrder"],
    hidden: hiddenUnlessAdmin,
    listSearchableFields: ["title"],
    useAsTitle: "title",
  },
  fields: payloadFields(decorationMethodEntity).all(),
  hooks: revalidator.hooks("decoration-methods", {
    isPublic: (doc) => doc.active !== false,
    tags: customOrderCatalogTags,
  }),
};
