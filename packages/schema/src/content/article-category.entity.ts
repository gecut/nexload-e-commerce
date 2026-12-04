import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug } from "../fields/semantic-fields";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: {
    slug: {
      index: true,
      label: "نامک",
      required: true,
      unique: true,
    },
    lock: { label: "قفل نامک", },
  },
});

export const articleCategoryEntity = defineEntity({
  name: "ArticleCategory",
  fields: {
    title: field.text({
      payload: { label: "عنوان", },
      required: true,
      trim: true,
    }),
    slug,
    slugLock,
    description: field.textarea({
      nullable: true,
      payload: { label: "توضیحات", },
      trim: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال", },
    }),
  },
});
