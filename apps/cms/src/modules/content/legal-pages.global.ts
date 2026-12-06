import { legalPagesEntity } from "@repo/schema/content/legal-pages";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly } from "../../shared/lib/principal.access";
import { configureRichTextEditor } from "../../shared/lib/rich-text-editor.util";
import { managedGlobal } from "./global-kit";

export const LegalPagesGlobal = managedGlobal({
  access: { update: adminOnly, },
  fields: configureRichTextEditor(payloadFields(legalPagesEntity).all(), "content", "article"),
  group: "محتوا",
  label: "صفحات حقوقی",
  slug: "legal-pages",
},);
