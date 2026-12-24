import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalSlug } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  // An article saves itself while somebody types its title. `publishedAt` stays when it is taken off the site.
  regenerateOnSourceChange: (stored) => stored.publishedAt == null,
  overrides: {
    slug: {
      admin: {
        description: "تا اولین انتشار از عنوان ساخته می‌شود و بعد ثابت می‌ماند. با تغییر لینک، لینک قبلی کار نمی‌کند.",
      },
      index: true,
      required: true,
      unique: true,
    },
  },
});

export const articleEntity = defineEntity({
  name: "Article",
  fields: {
    category: field.relationship({
      payload: {
        index: true,
        label: "دسته‌بندی",
        maxDepth: 1,
      },
      relationTo: "article-categories",
      required: true,
    }),
    title: field.text({
      payload: { label: "عنوان", },
      required: true,
      trim: true,
    }),
    slug,
    slugLock,
    excerpt: field.textarea({
      payload: { label: "خلاصه", },
      required: true,
      trim: true,
    }),
    content: field.richText({
      payload: { label: "محتوا", },
      required: true,
      schema: z.unknown(),
    }),
    featuredImage: field.upload({
      nullable: true,
      payload: { label: "تصویر شاخص", maxDepth: 1, },
      relationTo: "media",
    }),
    author: field.relationship({
      nullable: true,
      payload: { label: "نویسنده", maxDepth: 1, },
      relationTo: "staff",
    }),
    // A copy was never published, so its link must follow its title.
    publishedAt: canonicalJalaliDate(
      "publishedAt", {
        nullable: true,
        overrides: { admin: { readOnly: true, }, disableDuplicate: true, label: "زمان انتشار", },
      }
    ),
    publishedBy: field.relationship({
      nullable: true,
      payload: { disableDuplicate: true, label: "منتشرکننده", maxDepth: 1, },
      relationTo: "staff",
    }),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { label: "عنوان سئو", },
      trim: true,
    }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { label: "توضیحات سئو", },
      trim: true,
    }),
  },
});
