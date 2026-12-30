import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { productMediaEntity } from "@repo/schema/catalog/product-media";
import { APIError } from "payload";

import { productMediaTags, revalidator } from "@/modules/integration";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const primarySyncContext = "product-media-primary-sync";

function relationId(value: unknown): number {
  const id = typeof value === "number"
    ? value
    : value && typeof value === "object" && "id" in value
      ? (value as { id?: unknown }).id
      : undefined;

  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new APIError("این تصویر معتبر نیست؛ دوباره انتخاب کنید.", 400);
  }

  return id;
}

export const synchronizePrimaryProductMedia: CollectionBeforeChangeHook = async ({
  context,
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (context[primarySyncContext] === true) return data;

  const productId = relationId(data.product ?? originalDoc?.product);
  const primary = data.isPrimary ?? originalDoc?.isPrimary ?? false;

  if (operation === "create" && primary !== true) {
    const existing = await req.payload.count({
      collection: "product-media",
      overrideAccess: false,
      req,
      where: { product: { equals: productId, }, },
    });

    if (existing.totalDocs === 0) return { ...data, isPrimary: true, };
  }

  if (operation === "update" && originalDoc?.isPrimary === true && data.isPrimary === false) {
    throw new APIError("برای تغییر تصویر اصلی، تصویر دیگری را «تصویر اصلی» کنید.", 400);
  }
  if (primary !== true) return data;

  await req.payload.update({
    collection: "product-media",
    context: { ...context, [primarySyncContext]: true, },
    data: { isPrimary: false, },
    overrideAccess: false,
    req,
    user: req.user,
    where: {
      and: [
        { product: { equals: productId, }, },
        ...(typeof originalDoc?.id === "number" ? [{ id: { not_equals: originalDoc.id, }, }] : []),
      ],
    },
  });

  return data;
};

export const ProductMedia: CollectionConfig = {
  slug: "product-media",
  labels: { plural: "تصویرهای محصول", singular: "تصویر محصول", },
  access: { create: staffOnly, delete: staffOnly, read: publicRead, update: staffOnly },
  admin: { description: "تصویرهای این محصول و ترتیب آن‌ها.", hidden: true },
  fields: payloadFields(productMediaEntity).all(),
  hooks: {
    ...revalidator.hooks("product-media", {
      isPublic: () => true,
      tags: ({ doc, previousDoc, },) => productMediaTags(doc, previousDoc,),
    },),
    beforeChange: [synchronizePrimaryProductMedia],
  },
  indexes: [{ fields: ["product", "media"], unique: true }],
};
