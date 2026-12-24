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

/** The server writes both at the publication. The bulk edit of Payload ignores `readOnly`. */
const publication = { disableBulkEdit: true, readOnly: true, };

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
      payload: { label: "عنوان مقاله", },
      required: true,
      trim: true,
    }),
    slug,
    slugLock,
    excerpt: field.textarea({
      payload: {
        admin: { description: "یک یا دو جمله که زیر عنوان مقاله دیده می‌شود.", },
        label: "خلاصه مقاله",
      },
      required: true,
      trim: true,
    }),
    content: field.richText({
      payload: { label: "متن مقاله", },
      required: true,
      schema: z.unknown(),
    }),
    featuredImage: field.upload({
      nullable: true,
      payload: { label: "تصویر اصلی مقاله", maxDepth: 1, },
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
        overrides: {
          label: "زمان انتشار",
          admin: { ...publication, description: "هنگام انتشار، خودکار پر می‌شود.", },
          disableDuplicate: true,
        },
      }
    ),
    publishedBy: field.relationship({
      nullable: true,
      payload: { label: "منتشرکننده", maxDepth: 1, admin: publication, disableDuplicate: true, },
      relationTo: "staff",
    }),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { admin: { description: "حداکثر ۷۰ حرف.", }, label: "عنوان در گوگل", },
      trim: true,
    }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { admin: { description: "یک یا دو جمله؛ حداکثر ۱۷۰ حرف.", }, label: "توضیح در گوگل", },
      trim: true,
    }),
  },
});
