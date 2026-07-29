import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { z } from "zod";

import {
  canonicalJalaliDate,
  canonicalSlug,
  inverseJoinField
} from "../semantic-fields";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const productEntity = defineEntity({
  name: "Product",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
    description: field.richText({
      nullable: true,
      schema: z.unknown(),
    }),
    status: field.select({
      defaultValue: "draft",
      payload: { index: true, },
      values: [
        "draft",
        "published",
        "retired"
      ] as const,
    }),
    publishedAt: canonicalJalaliDate(
      "publishedAt", {
        nullable: true,
        overrides: { label: "زمان انتشار", },
      }
    ),
    publishedBy: field.relationship({
      nullable: true,
      payload: { label: "منتشرکننده", maxDepth: 1, },
      relationTo: "staff",
    }),
    seoTitle: field.text({ maxLength: 70, nullable: true, trim: true, }),
    seoDescription: field.textarea({ maxLength: 170, nullable: true, trim: true, }),
    variants: inverseJoinField(
      "product-variants", "product"
    ),
    categories: inverseJoinField(
      "product-categories", "product"
    ),
    media: inverseJoinField(
      "product-media", "product"
    ),
    tags: inverseJoinField(
      "product-tags", "product"
    ),
  },
});

export const createProductInput = productEntity.schema(({ pick, }) => pick(
  [
    "title",
    "slug",
    "slugLock",
    "description",
    "status",
    "publishedAt",
    "publishedBy",
    "seoTitle",
    "seoDescription"
  ], {
    optional: [
      "slug",
      "slugLock",
      "description",
      "status",
      "publishedAt",
      "publishedBy",
      "seoTitle",
      "seoDescription"
    ],
  }
));

export const updateProductInput = createProductInput.partial();

export const publicProductSchema = productEntity.schema(({ fields, z: schema, }) => schema.object({
  id: productEntity.idSchema,
  description: fields.description,
  slug: fields.slug,
  title: fields.title,
}));
