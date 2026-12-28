import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const brandEntity = defineEntity({
  name: "Brand",
  fields: {
    title: field.text({ payload: { label: "نام برند", }, required: true, trim: true, }),
    slug,
    slugLock,
    logo: field.upload({
      nullable: true,
      payload: {
        admin: { description: "فقط برندی که لوگو دارد در صفحه اصلی دیده می‌شود.", },
        label: "لوگو",
        maxDepth: 1,
      },
      relationTo: "media",
    }),
  },
});
