import type { CollectionConfig } from "payload";

import { inquiryEntity } from "@repo/schema/inquiries/inquiry";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { serviceOrStaff, staffOnly } from "../../shared/lib/principal.access";

export const Inquiries: CollectionConfig = {
  slug: "inquiries",
  labels: { plural: "پیام‌ها و درخواست‌های همکاری", singular: "پیام یا درخواست همکاری", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrStaff,
    delete: staffOnly,
    read: staffOnly,
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["kind", "fullName", "phone", "status", "createdAt"],
    group: "ارتباط با مشتریان",
    listSearchableFields: ["fullName", "phone", "email", "businessName"],
    useAsTitle: "fullName",
  },
  fields: payloadFields(inquiryEntity).all(),
};
