import type { CollectionConfig } from "payload";

import { tagEntity } from "@repo/schema/catalog/tag";

import { revalidator, tagCollectionTags } from "@/modules/integration";
import { mergeSearchHooks, taxonomySearchHooks } from "@/modules/search";
import { nobody, publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Tags: CollectionConfig = {
  slug: "tags",
  labels: { plural: "برچسب‌ها", singular: "برچسب", },
  defaultSort: "title",
  access: { create: staffOnly, delete: nobody, read: publicRead, update: staffOnly },
  admin: {
    description: "برچسب‌هایی مثل فصل و جنس که به مشتری کمک می‌کنند محصول را راحت‌تر پیدا کند.",
    useAsTitle: "title",
  },
  fields: payloadFields(tagEntity).all(),
  hooks: mergeSearchHooks(revalidator.hooks("tags", {
    isPublic: () => true,
    tags: tagCollectionTags,
  },), taxonomySearchHooks(["slug", "title"])),
};
