import type { CollectionConfig } from "payload";

import { tagEntity } from "@repo/schema/catalog/tag";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, publicRead, staffOnly } from "../../shared/lib/principal.access";
import { tagCollectionTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

export const Tags: CollectionConfig = {
  slug: "tags",
  labels: { plural: "برچسب‌ها", singular: "برچسب", },
  access: { create: staffOnly, delete: nobody, read: publicRead, update: staffOnly },
  admin: {
    defaultColumns: ["title", "slug", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: payloadFields(tagEntity).all(),
  hooks: revalidator.hooks("tags", {
    isPublic: () => true,
    tags: tagCollectionTags,
  },),
};
