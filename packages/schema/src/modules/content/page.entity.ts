import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalSlug } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const pageEntity = defineEntity({
  name: "Page",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
    content: field.richText({ schema: z.unknown(), }),
    publishedAt: canonicalJalaliDate(
      "publishedAt", { nullable: true, overrides: { admin: { readOnly: true, }, disableDuplicate: true, }, }
    ),
    seoTitle: field.text({ maxLength: 70, nullable: true, }),
    seoDescription: field.textarea({ maxLength: 170, nullable: true, }),
  },
});
