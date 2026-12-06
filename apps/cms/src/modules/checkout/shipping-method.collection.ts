import type { CollectionConfig } from "payload";

import { shippingMethodEntity } from "@repo/schema/checkout/shipping-method";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, publishedOrStaff, staffOnly } from "../../shared/lib/principal.access";
import { shippingMethodTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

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
    defaultColumns: ["title", "code", "price", "freeAbove", "active"],
    group: "فروش و سفارش",
    listSearchableFields: ["title", "code"],
    useAsTitle: "title",
  },
  fields: payloadFields(shippingMethodEntity).all(),
  hooks: revalidator.hooks("shipping-methods", {
    isPublic: (doc,) => doc.active !== false,
    tags: shippingMethodTags,
  },),
};
