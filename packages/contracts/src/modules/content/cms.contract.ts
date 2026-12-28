import { pageEntity } from "@repo/schema";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import { faqEntity } from "@repo/schema/content/faq";
import { legalPageFields, legalPageKeys } from "@repo/schema/content/legal-pages";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import { brandProjectionSchema, categoryProjectionSchema, mediaProjectionSchema, productCardSchema } from "../catalog/index";
import {
  articleCardProjectionSchema,
  articleCategoryProjectionSchema,
  articleDetailProjectionSchema,
  contactChannelProjectionSchema,
  homePageProjectionSchema
} from "./projection.schema";

const navigationItemSchema = z.object({
  label: z.string().min(1),
  newTab: z.boolean(),
  url: z.string().min(1),
});

const trustBadgeSchema = z.object({
  code: z.string().min(1),
  id: z.string().min(1),
}).nullable();

const legalPageKeySchema = z.enum(legalPageKeys);

export const contentCmsContract = {
  getArticle: operation({
    errors: commerceOperationErrors,
    input: z.object({ slug: articleEntity.fields.slug.schema, }),
    output: articleDetailProjectionSchema,
  }),
  getLanding: operation({
    errors: commerceOperationErrors,
    input: z.object({
      /** The signed token of the panel preview: with it the answer is the draft; a bad or old one is `FORBIDDEN`. */
      previewToken: z.string().min(1)
        .max(1_000)
        .optional(),
    }),
    output: z.object({
      /** Only brands with a logo. */
      brands: z.array(brandProjectionSchema.extend({ logo: mediaProjectionSchema, })),
      categories: z.array(categoryProjectionSchema),
      faqs: z.array(z.object({
        answer: faqEntity.fields.answer.schema,
        category: faqEntity.fields.category.schema,
        id: faqEntity.idSchema,
        question: faqEntity.fields.question.schema,
      })),
      featuredProducts: z.array(productCardSchema),
      home: homePageProjectionSchema,
      latestArticles: z.array(articleCardProjectionSchema),
      contactChannels: z.array(contactChannelProjectionSchema),
      navigation: z.array(navigationItemSchema),
      storeName: z.string().min(1),
    }),
  }),
  getLegalPage: operation({
    errors: commerceOperationErrors,
    input: z.object({ key: legalPageKeySchema, }),
    output: z.object({
      content: legalPageFields.content.schema,
      key: legalPageKeySchema,
      seoDescription: legalPageFields.seoDescription.schema,
      seoTitle: legalPageFields.seoTitle.schema,
      title: legalPageFields.title.schema,
      updatedOn: legalPageFields.updatedOn.schema,
    }),
  }),
  getPage: operation({
    errors: commerceOperationErrors,
    input: z.object({ slug: pageEntity.fields.slug.schema, }),
    output: z.object({
      content: pageEntity.fields.content.schema,
      seoDescription: pageEntity.fields.seoDescription.schema,
      seoTitle: pageEntity.fields.seoTitle.schema,
      slug: pageEntity.fields.slug.schema,
      title: pageEntity.fields.title.schema,
    }),
  }),
  getSiteChrome: operation({
    input: z.object({}),
    output: z.object({
      categories: z.array(categoryProjectionSchema.pick({ id: true, image: true, parentId: true, slug: true, title: true, })),
      legalLinks: z.array(z.object({
        key: legalPageKeySchema,
        title: legalPageFields.title.schema,
      })),
      // The top banner announcement; null hides the banner. Its icons are the `banner` channels.
      bannerText: z.string().nullable(),
      contactChannels: z.array(contactChannelProjectionSchema),
      navigation: z.array(navigationItemSchema),
      // Copy every product page shares: one entry per non-empty line of the store settings text.
      productPage: z.object({
        careGuide: z.array(z.string().min(1,),),
        purchaseNotes: z.array(z.string().min(1,),),
      }),
      storeName: z.string().min(1),
      trust: z.object({
        enamad: trustBadgeSchema,
        samandehi: trustBadgeSchema,
      }),
    }),
  }),
  listArticleCategories: operation({
    input: z.object({}),
    output: z.array(articleCategoryProjectionSchema),
  }),
  listArticles: operation({
    input: z.object({
      categorySlug: articleCategoryEntity.fields.slug.schema.optional(),
      page: pageNumberSchema,
      pageSize: pageSizeSchema,
      query: z.string().trim()
        .max(200)
        .optional(),
    }),
    output: z.object({
      items: z.array(articleCardProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
} as const satisfies CMSOperationsTree;
