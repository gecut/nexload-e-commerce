import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

/**
 * The family a feature tag belongs to (owner decision 2026-12-09). The shop filter shows one fold
 * per group; `promo` tags leave the filter for quick chips above the grid; `other` is the safe
 * default for a tag nobody filed yet.
 */
export const tagGroups = ["season", "material", "style", "customization", "audience", "promo", "other"] as const;

export type TagGroup = (typeof tagGroups)[number];

export const tagEntity = defineEntity({
  name: "Tag",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
    group: field.select({
      defaultValue: "other",
      labels: {
        audience: "مخاطب",
        customization: "سفارشی‌سازی",
        material: "جنس",
        other: "سایر",
        promo: "فروش و تبلیغ",
        season: "فصل",
        style: "مدل",
      },
      payload: { index: true, label: "گروه", },
      required: true,
      values: tagGroups,
    }),
  },
});

export const publicTagSchema = tagEntity.schema(({ fields, z, }) => z.object({ id: tagEntity.idSchema, slug: fields.slug, title: fields.title, }));
