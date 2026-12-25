import type { CollectionConfig } from "payload";

import { faqEntity } from "@repo/schema/content/faq";

import { faqTags, revalidator } from "@/modules/integration";
import { configureRichTextEditor, publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Faqs: CollectionConfig = {
  slug: "faqs",
  labels: { plural: "پرسش‌های متداول", singular: "پرسش متداول", },
  defaultSort: "sortOrder",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("published", true),
    update: staffOnly,
  },
  admin: {
    description: "پرسش‌هایی که مشتریان زیاد می‌پرسند و پاسخ آن‌ها.",
    useAsTitle: "question",
  },
  fields: configureRichTextEditor(
    payloadFields(faqEntity).all(), "answer", "short"
  ),
  hooks: revalidator.hooks("faqs", {
    isPublic: (doc,) => doc.published === true,
    tags: faqTags,
  },),
};
