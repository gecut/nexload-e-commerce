import type { CollectionConfig } from "payload";

import { inquiryEntity } from "@repo/schema/inquiries/inquiry";

import { serviceOrStaff, staffListSearch, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Inquiries: CollectionConfig = {
  slug: "inquiries",
  labels: { plural: "پیام‌ها", singular: "پیام", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrStaff,
    delete: staffOnly,
    read: staffOnly,
    update: staffOnly,
  },
  admin: {
    description:
      "پیام‌هایی که از فرم تماس یا فرم همکاری سایت رسیده است. بعد از جواب دادن، وضعیت را «رسیدگی‌شده» کنید.",
    useAsTitle: "fullName",
  },
  fields: payloadFields(inquiryEntity).all(),
  hooks: {
    beforeOperation: [staffListSearch("inquiries")],
  },
};
