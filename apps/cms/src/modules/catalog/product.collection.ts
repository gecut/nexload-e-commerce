import { productEntity } from "@repo/schema/catalog/product";
import { APIError } from "payload";

import { publishedOrStaff, staffOnly } from "../access";
import { configureRichTextEditor } from "../content/rich-text-editor";
import { cacheInvalidationHooks } from "../integration/cache-invalidation.hooks";

import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  Field,
  SelectField,
} from "payload";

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

  const categories = await req.payload.count({
    collection: "product-categories",
    overrideAccess: false,
    req,
    where: { product: { equals: originalDoc.id } },
  });
  if (categories.totalDocs === 0) {
    throw new APIError("انتشار محصول بدون دسته‌بندی مجاز نیست.", 400);
  }

  return data;
};

const productFields = productEntity.payload;

const statusField = productFields.field("status") as SelectField;
statusField.admin = { ...statusField.admin, position: "sidebar" };

const productFormFields: Field[] = [
  statusField,
  {
    type: "tabs",
    tabs: [
      {
        label: "اطلاعات اصلی",
        fields: productFields.pick([
          "title",
          "slug",
          "slugLock",
          "description",
        ]),
      },
      {
        label: "دسته‌بندی و برچسب",
        fields: productFields.pick(["categories", "tags"]),
      },
      {
        label: "تنوع و قیمت‌گذاری",
        fields: productFields.pick(["variants"]),
      },
      {
        label: "رسانه",
        fields: productFields.pick(["media"]),
      },
      {
        label: "سئو",
        fields: productFields.pick(["seoTitle", "seoDescription"]),
      },
    ],
  },
];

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
    defaultColumns: ["title", "status", "slug", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    productFormFields,
    "description",
    "product-description",
  ),
  hooks: {
    ...cacheInvalidationHooks("product"),
    beforeChange: [enforcePublishInvariant],
  },
};
