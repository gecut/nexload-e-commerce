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
  labels: { plural: "صفحه‌های سایت", singular: "صفحه سایت", },
  defaultSort: "-updatedAt",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("_status", "published"),
    update: staffOnly,
  },
  admin: {
    description: "صفحه‌های ثابت سایت، مثل «درباره ما». تا وقتی صفحه را منتشر نکنید، مشتری آن را نمی‌بیند.",
    preview: storefrontPreview(""),
    useAsTitle: "title",
  },
  fields: configureRichTextEditor(
    payloadFields(pageEntity).all(), "content", "long"
  ),
  hooks: {
    ...revalidator.hooks("pages", {
      tags: ({ doc, previousDoc, },) => pageTags(doc, previousDoc,),
    },),
    beforeValidate: [rejectReservedPageSlug],
  },
  versions: { drafts: true, },
};
