import { oc } from "@orpc/contract";
import { articleEntity } from "@repo/schema/content/article";
import { articleCategoryEntity } from "@repo/schema/content/article-category";
import * as z from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import { articleCardProjectionSchema, articleDetailProjectionSchema } from "./projection.schema";

export const contentApiContract = {
  getArticle: oc.route({ method: "GET", path: "/content/articles/{slug}", })
    .input(z.object({ slug: articleEntity.fields.slug.schema, }))
    .output(articleDetailProjectionSchema),
  listArticles: oc.route({ method: "GET", path: "/content/articles", })
    .input(pageInputSchema.extend({
      categorySlug: articleCategoryEntity.fields.slug.schema.optional(),
      query: z.string().trim()
        .max(200)
        .optional(),
    }))
    .output(z.object({
      items: z.array(articleCardProjectionSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
};
