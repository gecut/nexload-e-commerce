import { notFound } from "next/navigation";

import { getArticleCategories, getArticles, searchArticles } from "@/modules/content/server";
import { BRAND_NAME, formatNumber } from "@/shared/lib";
import { Breadcrumbs, Pagination } from "@/shared/ui";

import type { BlogSearchParams } from "./_search-params.util";

import { BlogEmptyState } from "./_empty-state.comp";
import { BlogCategoryStep, BlogSearch } from "./_filters.comp";
import { blogHref } from "./_search-params.util";
import { BlogCard } from "./card.comp";

type BlogListProps = {
  applied: BlogSearchParams;
  /** A view of `/blogs/results`. A page number past the end then says so; an address of its own is a missing page. */
  isResults?: boolean;
};

const pageSize = 13;
const cachedPageLimit = 20;

/** A page of the whole magazine, `null` past the last one. As for the shop, only a page that exists becomes a cache key. */
async function readStoredPage(page: number) {
  const first = await getArticles({ page: 1, pageSize });

  if (page === 1) return first;

  return page <= first.totalPages ? getArticles({ page, pageSize }) : null;
}

/** Only what visitors share is cached: free text, a made-up category or a page number without end is a new key each time. */
function readResults({ category, page, q }: BlogSearchParams, categories: ReadonlyArray<{ slug: string }>) {
  const isShared = q === undefined && page <= cachedPageLimit && (!category || categories.some((item) => item.slug === category));

  return isShared ? getArticles({ category, page, pageSize }) : searchArticles({ category, page, pageSize, q });
}

export async function BlogListPage({ applied, isResults = false }: BlogListProps) {
  const { category, page, q } = applied;
  const categories = await getArticleCategories();
  const result = isResults ? await readResults(applied, categories) : await readStoredPage(page);

  if (!result) notFound();
  const [featured, ...articles] = result.items;
  const activeCategory = categories.find((item) => item.slug === category);
  // The editor's pick leads only the unfiltered first page; anywhere else every article is an equal cell.
  const leadsWithFeatured =
    featured !== undefined &&
    result.page === 1 &&
    category === undefined &&
    q === undefined;
  const gridArticles = leadsWithFeatured
    ? articles
    : featured
      ? [featured, ...articles]
      : [];

  return (
    <div className="site-container pt-header-clear pb-section">
      {/* The listing header: breadcrumb, the magazine's title with one line about it and the search
          on the end side, then the category step. The count heads the results below. */}
      <header className="flex flex-col gap-6">
        <Breadcrumbs
          items={
            activeCategory
              ? [
                  { label: "خانه", href: "/" },
                  { label: "مجله", href: "/blogs" },
                  { label: activeCategory.title },
                ]
              : [{ label: "خانه", href: "/" }, { label: "مجله" }]
          }
        />
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="type-page-title font-semibold text-balance wrap-anywhere">
              {activeCategory ? activeCategory.title : `مجله ${BRAND_NAME}`}
            </h1>
            <p className="type-body text-muted mt-2 max-w-xl text-pretty">
              راهنمای انتخاب، نکته‌های نگهداری و تازه‌های فروشگاه.
            </p>
          </div>
          <BlogSearch
            activeCategory={category}
            className="md:w-80 md:shrink-0"
            query={q}
          />
        </div>
        <BlogCategoryStep activeCategory={category} categories={categories} />
      </header>

      <section aria-labelledby="blog-results-heading" className="mt-8">
        <h2
          className="type-body min-w-0 pb-6 tabular-nums"
          id="blog-results-heading"
        >
          <span className="font-semibold">
            {formatNumber(result.totalItems)} مقاله
          </span>
          <span className="text-muted">
            {" "}
            · {q ? `نتیجهٔ «${q}»` : (activeCategory?.title ?? "همه")}
          </span>
        </h2>

        {result.items.length === 0 ? (
          <BlogEmptyState
            filtered={category !== undefined || q !== undefined}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {leadsWithFeatured ? (
              <div className="md:col-span-2 xl:col-span-3">
                <BlogCard article={featured} featured titleAs="h3" />
              </div>
            ) : null}
            {gridArticles.map((article) => (
              <BlogCard key={String(article.id)} article={article} />
            ))}
          </div>
        )}
        <Pagination
          className="mt-10"
          currentPage={result.page}
          hrefFor={(page) => blogHref({ ...applied, page })}
          totalPages={result.totalPages}
        />
      </section>
    </div>
  );
}
