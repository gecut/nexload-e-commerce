import type { CollectionConfig } from "payload";

import { faqEntity } from "@repo/schema/content/faq";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { configureRichTextEditor } from "../../lib/rich-text-editor";
import { publishedOrStaff, staffOnly } from "../access";
import { faqTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";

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
    payloadFields(faqEntity).all(), "answer", "standard"
  ),
  hooks: revalidator.hooks("faqs", {
    isPublic: (doc,) => doc.published === true,
    tags: faqTags,
  },),
};
