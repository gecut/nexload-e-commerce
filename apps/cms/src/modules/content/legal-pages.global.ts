import { legalPagesEntity } from "@repo/schema/content/legal-pages";

import { adminOnly, configureRichTextEditor, hiddenUnlessAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { managedGlobal } from "./managed-global.service";

export const LegalPagesGlobal = managedGlobal({
  access: { update: adminOnly, },
  admin: {
    description: "متن قوانین، حریم خصوصی و بازگرداندن کالا. صفحه‌ای که متن ندارد، در سایت دیده نمی‌شود.",
    hidden: hiddenUnlessAdmin,
  },
  fields: configureRichTextEditor(payloadFields(legalPagesEntity).all(), "content", "long"),
  label: "قوانین و حریم خصوصی",
  slug: "legal-pages",
},);
