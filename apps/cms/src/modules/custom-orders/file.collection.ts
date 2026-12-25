import type { CollectionConfig, Field } from "payload";

import path from "node:path";

import { customOrderFileEntity } from "@repo/schema/custom-orders/custom-order-file";

import { hiddenUnlessStaff, nobody, serviceOrStaff } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/*
 * Payload adds the fields of a file after the plugins ran and merges a field of the same name into its own. These six
 * say nothing to staff, so the list offers only the name of the file. Without `hidden` the page would have to place them.
 */
const fileFields = ([
  { name: "url", label: "لینک فایل", type: "text" },
  { name: "thumbnailURL", label: "لینک تصویر کوچک", type: "text" },
  { name: "mimeType", label: "نوع فایل", type: "text" },
  { name: "filesize", label: ({ t }) => t("upload:fileSize"), type: "number" },
  { name: "width", label: ({ t }) => t("upload:width"), type: "number" },
  { name: "height", label: ({ t }) => t("upload:height"), type: "number" },
] satisfies Field[]).map((field): Field => ({
  ...field,
  admin: { disableListColumn: true, disableListFilter: true, hidden: true },
}));

export const CustomOrderFiles: CollectionConfig = {
  slug: "custom-order-files",
  labels: { plural: "فایل‌های طرح", singular: "فایل طرح" },
  access: {
    create: serviceOrStaff,
    delete: nobody,
    read: nobody,
    update: serviceOrStaff,
  },
  admin: {
    description: "فایل‌های طرحی که برای سفارش‌های اختصاصی فرستاده شده است.",
    hidden: hiddenUnlessStaff,
    useAsTitle: "filename",
  },
  fields: [...payloadFields(customOrderFileEntity).all(), ...fileFields],
  upload: {
    crop: false,
    focalPoint: false,
    staticDir: path.resolve(process.cwd(), "private/custom-order-files"),
  },
};
