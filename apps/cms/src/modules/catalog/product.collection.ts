import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { productEntity } from "@repo/schema/catalog/product";
import { APIError } from "payload";

import { productDocumentTags, revalidator, withdrawnProductTags } from "@/modules/integration";
import { mergeSearchHooks, productSearchHooks } from "@/modules/search";
import {
  configureRichTextEditor,
  nobody,
  publishedOrStaff,
  staffOnly,
  storefrontPreview,
} from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { rejectReservedProductSlug } from "./_reserved-slug.before-validate";

const enforcePublishInvariant: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const status = data.status ?? originalDoc?.status ?? "draft";

  if (status !== "published") return data;

  if (operation === "create") {
    throw new APIError("اول محصول را ذخیره کنید و یک مدل فعال بسازید، بعد منتشر کنید.", 400);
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
    throw new APIError("برای انتشار، اول یک مدل فعال بسازید.", 400);
  }

  const categories = await req.payload.count({
    collection: "product-categories",
    overrideAccess: false,
    req,
    where: { product: { equals: originalDoc.id } },
  });

  if (categories.totalDocs === 0) {
    throw new APIError("برای انتشار، اول یک دسته‌بندی انتخاب کنید.", 400);
  }

  return data;
};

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
    description: "محصولات فروشگاه. برای نمایش در سایت، هر محصول حداقل یک مدل فعال و یک دسته‌بندی لازم دارد.",
    preview: storefrontPreview("/shop"),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    payloadFields(productEntity).all(),
    "description",
    "long",
  ),
  hooks: mergeSearchHooks({
    ...revalidator.hooks("products", {
      // The rule itself decides what a visitor sees.
      isPublic: () => true,
      expire: ({ doc, previousDoc, },) => withdrawnProductTags(doc, previousDoc,),
      tags: ({ doc, previousDoc, },) => productDocumentTags(doc, previousDoc,),
    },),
    beforeChange: [enforcePublishInvariant],
    beforeValidate: [rejectReservedProductSlug],
  }, productSearchHooks()),
};
