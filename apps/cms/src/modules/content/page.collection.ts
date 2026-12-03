import type { CollectionConfig } from "payload";

import { pageEntity } from "@repo/schema/content/page";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publishedOrStaff, staffOnly } from "../access";
import { cacheInvalidationHooks } from "../integration/cache-invalidation.hooks";
import { configureRichTextEditor } from "./rich-text-editor";

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { plural: "صفحه‌ها", singular: "صفحه", },
  defaultSort: "-updatedAt",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("_status", "published"),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["title", "slug", "_status", "updatedAt"],
    group: "محتوا",
    listSearchableFields: ["title", "slug"],
    preview: (doc) => (doc.slug ? `http://localhost:3000/${doc.slug}` : null),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    payloadFields(pageEntity).all(), "content", "article"
  ),
  hooks: cacheInvalidationHooks("content"),
  versions: { drafts: true, },
};
