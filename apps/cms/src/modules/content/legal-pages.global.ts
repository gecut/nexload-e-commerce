import { legalPagesEntity } from "@repo/schema/content/legal-pages";

import { adminOnly, configureRichTextEditor } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { managedGlobal } from "./managed-global.service";

export const LegalPagesGlobal = managedGlobal({
  access: { update: adminOnly, },
  fields: configureRichTextEditor(payloadFields(legalPagesEntity).all(), "content", "article"),
  group: "محتوا",
  label: "صفحات حقوقی",
  slug: "legal-pages",
},);
