import "server-only";

import { getArticleCategories, getArticles, searchArticles } from "@/modules/content/server";

import { type BlogSearchParams, isSharedBlogSearch } from "./_search-params.util";

type BlogListRequest = {
  applied: BlogSearchParams;
  /** A view of `/blogs/results`: only what visitors share is stored. */
  isResults: boolean;
};

const pageSize = 13;

/** A page of the whole magazine, `null` past the last one. As for the shop, only a page that exists becomes a cache key. */
async function readStoredPage(page: number) {
  const first = await getArticles({ page: 1, pageSize });

  if (page === 1) return first;

  return page <= first.totalPages ? getArticles({ page, pageSize }) : null;
}

function readResults(applied: BlogSearchParams, categories: ReadonlyArray<{ slug: string }>) {
  const { category, page, q } = applied;

  return isSharedBlogSearch(applied, categories) ? getArticles({ category, page, pageSize }) : searchArticles({ category, page, pageSize, q });
}

/** The topics of the magazine and one page of its articles; `result` is `null` for a page that does not exist. */
export async function readBlogList({ applied, isResults }: BlogListRequest) {
  const categories = await getArticleCategories();
  const result = isResults ? await readResults(applied, categories) : await readStoredPage(applied.page);

  return { categories, result };
}
