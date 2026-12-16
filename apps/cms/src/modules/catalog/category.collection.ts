import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { categoryEntity } from "@repo/schema/catalog/category";
import { APIError } from "payload";

import { categoryTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, taxonomySearchHooks } from "@/modules/search";
import { nobody, publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const preventCategoryCycle: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const categoryId = originalDoc?.id;
  let parent = data.parent ?? originalDoc?.parent;
  const visited = new Set<number | string>();

  while (parent) {
    const parentId = typeof parent === "object" ? parent.id : parent;

    if (parentId === categoryId || visited.has(parentId)) {
      throw new APIError("انتخاب این والد باعث ایجاد چرخه در دسته‌بندی می‌شود.", 400);
    }
    visited.add(parentId);
    if (visited.size > 100) {
      throw new APIError("عمق دسته‌بندی بیش از حد مجاز است.", 400);
    }
    const parentCategory = await req.payload.findByID({
      collection: "categories",
      depth: 0,
      id: parentId,
      overrideAccess: false,
      req,
    });
    parent = parentCategory.parent;
  }

  return data;
};

export const Categories: CollectionConfig = {
  slug: "categories",
  labels: { plural: "دسته‌بندی‌ها", singular: "دسته‌بندی", },
  defaultSort: "sortOrder",
  access: {
    create: staffOnly,
    delete: nobody,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "parent", "sortOrder", "showOnHome", "active", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: payloadFields(categoryEntity).all(),
  hooks: mergeSearchHooks({
    ...revalidator.hooks("categories", {
      isPublic: (doc,) => doc.active !== false,
      tags: ({ doc, previousDoc, },) => categoryTags(doc, previousDoc,),
    },),
    beforeChange: [preventCategoryCycle],
  }, taxonomySearchHooks(["slug", "title", "parent"])),
};
