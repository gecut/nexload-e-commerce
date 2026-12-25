import type { CollectionConfig } from "payload";

import { shippingMethodEntity } from "@repo/schema/checkout/shipping-method";

import { revalidator, shippingMethodTags } from "@/modules/integration";
import { nobody, publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ShippingMethods: CollectionConfig = {
  slug: "shipping-methods",
  labels: { plural: "روش‌های ارسال", singular: "روش ارسال", },
  defaultSort: "sortOrder",
  access: {
    create: staffOnly,
    delete: nobody,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    description: "روش‌هایی که مشتری برای ارسال سفارش انتخاب می‌کند، با هزینه و استان‌های هر کدام.",
    useAsTitle: "title",
  },
  fields: payloadFields(shippingMethodEntity).all(),
  hooks: revalidator.hooks("shipping-methods", {
    isPublic: (doc,) => doc.active !== false,
    tags: shippingMethodTags,
  },),
};
