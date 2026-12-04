import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug } from "../fields/semantic-fields";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const tagEntity = defineEntity({
  name: "Tag",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
  },
});

export const publicTagSchema = tagEntity.schema(({ fields, z, }) => z.object({ id: tagEntity.idSchema, slug: fields.slug, title: fields.title, }));
