import { staffEntity } from "@repo/schema/auth/staff";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { contactChannelKinds, contactChannelPlacements } from "@repo/schema/content/contact-channels";
import { heroVariants, type HomeSectionKey, homeSections } from "@repo/schema/content/home-sections";
import { z } from "zod";

import { mediaProjectionSchema } from "../catalog/index";

export const contactChannelProjectionSchema = z.object({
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

/** One section of the home page; the variants are the ones that this section has. */
function homeSectionSchema<TKey extends HomeSectionKey, const TVariants extends readonly [string, ...string[]]>(
  key: TKey,
  { variants, }: { variants: TVariants }
) {
  return z.object({ key: z.literal(key), variant: z.enum(variants), });
}

export const homeSectionProjectionSchema = z.discriminatedUnion("key", [
  homeSectionSchema("about", homeSections.about),
  homeSectionSchema("brands", homeSections.brands),
  homeSectionSchema("categories", homeSections.categories),
  homeSectionSchema("products", homeSections.products),
  homeSectionSchema("custom-order", homeSections["custom-order"]),
  homeSectionSchema("banner", homeSections.banner),
  homeSectionSchema("portfolio", homeSections.portfolio),
  homeSectionSchema("articles", homeSections.articles),
  homeSectionSchema("faq", homeSections.faq)
]);

export const homePageProjectionSchema = z.object({
  /** Null shows the default photo of the storefront. */
  bannerImage: mediaProjectionSchema.nullable(),
  heroVariant: z.enum(heroVariants),
  /** Only the visible sections, in their order; the hero always comes before them. */
  sections: z.array(homeSectionProjectionSchema),
});
