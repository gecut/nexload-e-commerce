import type { CollectionConfig } from "payload";

import { pageEntity } from "@repo/schema/content/page";

import { pageTags, revalidator } from "@/modules/integration";
import {
  configureRichTextEditor,
  publishedOrStaff,
  staffOnly,
  storefrontPreview,
} from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { rejectReservedPageSlug } from "./_reserved-slug.before-validate";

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
