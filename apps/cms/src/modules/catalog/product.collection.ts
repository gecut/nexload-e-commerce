import type {
  CollectionBeforeChangeHook,
  CollectionConfig,
  Field,
  SelectField,
} from "payload";

import { productEntity } from "@repo/schema/catalog/product";
import { APIError } from "payload";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, publishedOrStaff, staffOnly } from "../../shared/lib/principal.access";
import { configureRichTextEditor } from "../../shared/lib/rich-text-editor.util";
import { storefrontPreview } from "../../shared/lib/storefront-preview.util";
import { productDocumentTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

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

const availableProductFields = new Map(payloadFields(productEntity).all().map((field) => {
  if (!("name" in field)) {
    throw new Error("Product entity compiled an unnamed field.");
  }

  return [field.name, field] as const;
}));

function takeProductFields(names: readonly string[]): Field[] {
  return names.map((name) => {
    const field = availableProductFields.get(name);

    if (!field) throw new Error(`Product field "${name}" is missing or already mapped.`);
    availableProductFields.delete(name);

    return field;
  });
}

const [statusFieldCandidate] = takeProductFields(["status"]);

if (!statusFieldCandidate || statusFieldCandidate.type !== "select") {
  throw new Error("Product status must compile to a select field.");
}
const statusField: SelectField = statusFieldCandidate;
statusField.admin = { ...statusField.admin, position: "sidebar" };

const reviewAggregateFields = takeProductFields(["reviewCount", "ratingSum"]).map((field): Field => (
  "admin" in field ? { ...field, admin: { ...field.admin, position: "sidebar" } } as Field : field
));

const productFormFields: Field[] = [
  statusField,
  ...reviewAggregateFields,
  {
    type: "tabs",
    tabs: [
      {
        label: "اطلاعات اصلی",
        fields: takeProductFields([
          "title",
          "slug",
          "slugLock",
          "description",
        ]),
      },
      {
        label: "دسته‌بندی و برچسب",
        fields: takeProductFields(["categories", "tags"]),
      },
      {
        label: "تنوع و قیمت‌گذاری",
        fields: takeProductFields(["variants"]),
      },
      {
        label: "رسانه",
        fields: takeProductFields(["media"]),
      },
      {
        label: "سئو",
        fields: takeProductFields(["seoTitle", "seoDescription"]),
      },
    ],
  },
];

if (availableProductFields.size > 0) {
  throw new Error(`Unmapped product fields: ${[...availableProductFields.keys()].join(", ")}`);
}

export const Products: CollectionConfig = {
  slug: "products",
  labels: { plural: "محصولات", singular: "محصول", },
  defaultSort: "-updatedAt",
  access: {
    create: staffOnly,
    delete: nobody,
    read: publishedOrStaff("status", "published"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "status", "slug", "updatedAt"],
    group: "فروشگاه",
    listSearchableFields: ["title", "slug"],
    preview: storefrontPreview("/shop"),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    productFormFields,
    "description",
    "product-description",
  ),
  hooks: {
    ...revalidator.hooks("products", {
      isPublic: (doc,) => doc.status === "published",
      tags: ({ doc, previousDoc, },) => productDocumentTags(doc, previousDoc,),
    },),
    beforeChange: [enforcePublishInvariant],
  },
};
