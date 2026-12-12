import { staffEntity } from "@repo/schema/auth/staff";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { contactChannelKinds, contactChannelPlacements } from "@repo/schema/content/contact-channels";
import { z } from "zod";

import { mediaProjectionSchema } from "../catalog/index";

export const contactChannelProjectionSchema = z.object({
  bannerText: z.string().nullable(),
  handle: z.string().min(1),
  href: z.string().min(1),
  kind: z.enum(contactChannelKinds),
  label: z.string().min(1),
  placements: z.array(z.enum(contactChannelPlacements)),
});

export const articleCategoryProjectionSchema = z.object({
  description: articleCategoryEntity.fields.description.schema,
  id: articleCategoryEntity.idSchema,
  slug: articleCategoryEntity.fields.slug.schema,
  title: articleCategoryEntity.fields.title.schema,
});

export const articleCardProjectionSchema = z.object({
  category: articleCategoryProjectionSchema,
  excerpt: articleEntity.fields.excerpt.schema,
  featuredImage: mediaProjectionSchema.nullable(),
  id: articleEntity.idSchema,
  publishedAt: articleEntity.fields.publishedAt.schema,
  slug: articleEntity.fields.slug.schema,
  title: articleEntity.fields.title.schema,
});

export const articleDetailProjectionSchema = articleCardProjectionSchema.extend({
  author: z.object({
    displayName: z.string().trim()
      .min(1),
    id: staffEntity.idSchema,
  }).nullable(),
  content: articleEntity.fields.content.schema,
  seoDescription: articleEntity.fields.seoDescription.schema,
  seoTitle: articleEntity.fields.seoTitle.schema,
});
