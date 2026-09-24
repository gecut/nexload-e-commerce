import { faqEntity } from "@repo/schema/content/faq";

import { publishedOrStaff, staffOnly } from "../access";
import { configureRichTextEditor } from "./rich-text-editor";

import type { CollectionConfig } from "payload";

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
    defaultColumns: ["question", "category", "published", "sortOrder", "updatedAt"],
    group: "محتوا",
    listSearchableFields: ["question"],
    useAsTitle: "question",
  },
  fields: configureRichTextEditor(
    faqEntity.payload.all(), "answer", "standard"
  ),
};
