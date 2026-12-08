import type { CollectionConfig } from "payload";

import path from "node:path";

import { customOrderFileEntity } from "@repo/schema/custom-orders/custom-order-file";

import { hiddenUnlessStaff, nobody, serviceOrStaff } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CustomOrderFiles: CollectionConfig = {
  slug: "custom-order-files",
  labels: { plural: "فایل‌های سفارش اختصاصی", singular: "فایل سفارش اختصاصی" },
  access: {
    create: serviceOrStaff,
    delete: nobody,
    read: nobody,
    update: serviceOrStaff,
  },
  admin: {
    group: "سفارش اختصاصی",
    hidden: hiddenUnlessStaff,
    useAsTitle: "filename",
  },
  fields: payloadFields(customOrderFileEntity).all(),
  upload: {
    crop: false,
    focalPoint: false,
    staticDir: path.resolve(process.cwd(), "private/custom-order-files"),
  },
};
