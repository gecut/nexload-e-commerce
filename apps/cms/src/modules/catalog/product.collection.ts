import { productEntity } from "@repo/schema/catalog/product";
import { APIError } from "payload";

import { publishedOrStaff, staffOnly } from "../access";
import { configureRichTextEditor } from "../content/rich-text-editor";
import { cacheInvalidationHooks } from "../integration/cache-invalidation.hooks";

import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

const enforcePublishInvariant: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const status = data.status ?? originalDoc?.status ?? "draft";
  if (status !== "published") return data;

  if (operation === "create") {
    throw new APIError("ابتدا محصول را ذخیره و حداقل یک تنوع فعال ایجاد کنید.", 400);
  }

  const variants = await req.payload.count({
    collection: "product-variants",
    overrideAccess: false,
    req,
    where: {
      and: [
        { product: { equals: originalDoc.id, }, },
        { active: { equals: true, }, }
      ],
    },
  });
  if (variants.totalDocs === 0) {
    throw new APIError("انتشار محصول بدون تنوع فعال مجاز نیست.", 400);
  }

  const actor = req.user as { collection?: string; id?: number | string } | null;
  return {
    ...data,
    publishedAt: data.publishedAt ?? new Date().toISOString(),
    ...(actor?.collection === "staff" ? { publishedBy: actor.id, } : {}),
  };
};

export const Products: CollectionConfig = {
  slug: "products",
  labels: { plural: "محصولات", singular: "محصول", },
  defaultSort: "-updatedAt",
  access: {
    create: staffOnly,
    delete: () => false,
    read: publishedOrStaff("status", "published"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "status", "slug", "publishedAt", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    productEntity.payload.all(),
    "description",
    "product-description",
  ),
  hooks: {
    ...cacheInvalidationHooks("product"),
    beforeChange: [enforcePublishInvariant],
  },
};
