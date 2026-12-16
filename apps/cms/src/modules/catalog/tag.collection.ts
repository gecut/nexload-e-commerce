import type { CollectionConfig } from "payload";

import { tagEntity } from "@repo/schema/catalog/tag";

import { revalidator, tagCollectionTags } from "@/modules/integration";
import { mergeSearchHooks, taxonomySearchHooks } from "@/modules/search";
import { nobody, publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Tags: CollectionConfig = {
  slug: "tags",
  labels: { plural: "برچسب‌ها", singular: "برچسب", },
  access: { create: staffOnly, delete: nobody, read: publicRead, update: staffOnly },
  admin: {
    defaultColumns: ["title", "group", "slug", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: payloadFields(tagEntity).all(),
  hooks: mergeSearchHooks(revalidator.hooks("tags", {
    isPublic: () => true,
    tags: tagCollectionTags,
  },), taxonomySearchHooks(["slug", "title"])),
};
