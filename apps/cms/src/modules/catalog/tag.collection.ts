import { tagEntity } from "@repo/schema/catalog/tag";

import { publicRead, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

export const Tags: CollectionConfig = {
  slug: "tags",
  labels: { plural: "برچسب‌ها", singular: "برچسب", },
  access: { create: staffOnly, delete: () => false, read: publicRead, update: staffOnly },
  admin: {
    defaultColumns: ["title", "slug", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: tagEntity.payload.all(),
};
