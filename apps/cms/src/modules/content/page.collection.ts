import type { CollectionConfig } from "payload";

import { pageEntity } from "@repo/schema/content/page";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { publishedOrStaff, staffOnly } from "../../shared/lib/principal.access";
import { configureRichTextEditor } from "../../shared/lib/rich-text-editor.util";
import { storefrontPreview } from "../../shared/lib/storefront-preview.util";
import { pageTags } from "../integration/revalidation-rules";
import { revalidator } from "../integration/revalidator";
import { rejectReservedPageSlug } from "./reserved-slugs";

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
    preview: storefrontPreview(""),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    payloadFields(pageEntity).all(), "content", "article"
  ),
  hooks: {
    ...revalidator.hooks("pages", {
      tags: ({ doc, previousDoc, },) => pageTags(doc, previousDoc,),
    },),
    beforeValidate: [rejectReservedPageSlug],
  },
  versions: { drafts: true, },
};
