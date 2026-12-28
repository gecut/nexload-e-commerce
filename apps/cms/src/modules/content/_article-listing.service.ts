import type { PayloadRequest, Where } from "payload";

import { articleCardProjection } from "./_article.mapper";

/** One page of the published articles of the active categories, the newest first. */
export async function listPublishedArticles(
  req: PayloadRequest,
  input: { categorySlug?: string; page: number; pageSize: number; query?: string },
) {
  const filters: Where[] = [
    { _status: { equals: "published", }, },
    ...(input.categorySlug
      ? [{ "category.slug": { equals: input.categorySlug, }, } satisfies Where]
      : []),
    { "category.active": { equals: true, }, },
    ...(input.query ? [{ title: { contains: input.query, }, } satisfies Where] : []),
  ];
  const result = await req.payload.find({
    collection: "articles",
    depth: 1,
    limit: input.pageSize,
    overrideAccess: false,
    page: input.page,
    req,
    sort: ["-publishedAt", "-id"],
    where: { and: filters, },
  });

  return {
    items: result.docs.map((article) => articleCardProjection(article, req.url)),
    page: result.page ?? input.page,
    pageSize: input.pageSize,
    totalItems: result.totalDocs,
    totalPages: result.totalPages,
  };
}
