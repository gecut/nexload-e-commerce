import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug, inverseJoinField } from "../fields/semantic-fields";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

const lexicalDocumentSchema = z
  .object({
    root: z
      .object({
        children: z.array(z
          .object({
            type: z.string(),
            version: z.number().int(),
          })
          .passthrough()),
        direction: z.enum([
          "ltr",
          "rtl"
        ]).nullable(),
        format: z.enum([
          "left",
          "start",
          "center",
          "right",
          "end",
          "justify",
          ""
        ]),
        indent: z.number().int(),
        type: z.string(),
        version: z.number().int(),
      })
      .passthrough(),
  })
  .passthrough();

export const productEntity = defineEntity({
  name: "Product",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
    description: field.richText({
      nullable: true,
      schema: lexicalDocumentSchema,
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
    seoTitle: field.text({ maxLength: 70, nullable: true, trim: true, }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      trim: true,
    }),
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
    "seoTitle",
    "seoDescription"
  ], {
    optional: [
      "slug",
      "slugLock",
      "description",
      "status",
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
