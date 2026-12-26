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
      throw new APIError("یک دسته‌بندی نمی‌تواند زیرمجموعه خودش باشد. مورد دیگری انتخاب کنید.", 400);
    }
    visited.add(parentId);
    if (visited.size > 100) {
      throw new APIError("دسته‌بندی‌ها بیش از حد داخل هم رفته‌اند. دسته‌بندی بالاتری انتخاب کنید.", 400);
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
    description: "دسته‌بندی‌هایی که مشتری محصولات را با آن‌ها پیدا می‌کند.",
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
