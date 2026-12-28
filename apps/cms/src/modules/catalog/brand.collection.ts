import type { CollectionConfig } from "payload";

import { brandEntity } from "@repo/schema/catalog/brand";

import { brandTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, taxonomySearchHooks } from "@/modules/search";
import { adminOnly, publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { preventUsedBrandDelete } from "./_brand-delete.service";

export const Brands: CollectionConfig = {
  slug: "brands",
  labels: { plural: "برندها", singular: "برند", },
  defaultSort: "title",
  access: { create: staffOnly, delete: adminOnly, read: publicRead, update: staffOnly },
  admin: {
    description: "برندهای محصولات فروشگاه. لوگوی برندها در صفحه اصلی سایت دیده می‌شود.",
    useAsTitle: "title",
  },
  fields: payloadFields(brandEntity).all(),
  hooks: mergeSearchHooks({
    ...revalidator.hooks("brands", {
      isPublic: () => true,
      tags: brandTags,
    },),
    beforeDelete: [preventUsedBrandDelete],
  }, taxonomySearchHooks(["slug", "title"])),
};
