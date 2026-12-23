import type { CollectionConfig } from "payload";

import { hatSizeEntity } from "@repo/schema/custom-orders/hat-size";

import { customOrderCatalogTags, revalidator } from "@/modules/integration";
import { adminOnly, hiddenUnlessAdmin, publicRead } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const HatSizes: CollectionConfig = {
  slug: "hat-sizes",
  labels: { plural: "سایزهای کلاه", singular: "سایز کلاه" },
  defaultSort: "sortOrder",
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: publicRead,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ["title", "sortOrder", "active"],
    hidden: hiddenUnlessAdmin,
    listSearchableFields: ["title"],
    useAsTitle: "title",
  },
  fields: payloadFields(hatSizeEntity).all(),
  hooks: revalidator.hooks("hat-sizes", {
    isPublic: (doc) => doc.active !== false,
    tags: customOrderCatalogTags,
  }),
};
