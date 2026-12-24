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
    title: field.text({ payload: { label: "عنوان صفحه", }, required: true, trim: true, }),
    slug,
    slugLock,
    content: field.richText({ payload: { label: "متن صفحه", }, schema: z.unknown(), }),
    // Nothing reads this time, so the panel does not show it.
    publishedAt: canonicalJalaliDate(
      "publishedAt", {
        nullable: true,
        overrides: {
          label: "زمان انتشار",
          admin: { disableBulkEdit: true, readOnly: true, },
          disableDuplicate: true,
        },
      }
    ),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { admin: { description: "حداکثر ۷۰ حرف.", }, label: "عنوان در گوگل", },
    }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { admin: { description: "یک یا دو جمله؛ حداکثر ۱۷۰ حرف.", }, label: "توضیح در گوگل", },
    }),
  },
});
