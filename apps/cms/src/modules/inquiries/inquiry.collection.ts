import { inquiryEntity } from "@repo/schema/inquiries/inquiry";

import { serviceOrStaff, staffOnly } from "../access";

import type { CollectionConfig } from "payload";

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
  fields: inquiryEntity.payload.all(),
};
