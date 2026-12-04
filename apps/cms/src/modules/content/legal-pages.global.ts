import { legalPagesEntity } from "@repo/schema/content/legal-pages";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly } from "../access";
import { managedGlobal } from "./global-kit";
import { configureRichTextEditor } from "./rich-text-editor";

export const LegalPagesGlobal = managedGlobal({
  access: { update: adminOnly, },
  fields: configureRichTextEditor(payloadFields(legalPagesEntity).all(), "content", "article"),
  group: "محتوا",
  label: "صفحات حقوقی",
  slug: "legal-pages",
},);
