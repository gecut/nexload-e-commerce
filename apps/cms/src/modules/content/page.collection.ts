import { pageEntity } from "@repo/schema/content/page";

import { publishedOrStaff, staffOnly } from "../access";
import { configureRichTextEditor } from "./rich-text-editor";
import { cacheInvalidationHooks } from "../integration/cache-invalidation.hooks";

import type { CollectionConfig } from "payload";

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
    preview: (doc) => (doc?.slug ? `http://localhost:3000/${doc.slug}` : null),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    pageEntity.payload.all(), "content", "article"
  ),
  hooks: cacheInvalidationHooks("content"),
  versions: { drafts: true, },
};
