import { Suspense } from "react";

import { getArticleCategories, getArticles } from "@/modules/content/server";
import { BRAND_NAME, formatNumber } from "@/shared/lib";
import { Breadcrumbs, Pagination } from "@/shared/ui";

import { BlogEmptyState } from "./_empty-state.comp";
import { BlogCategoryStep, BlogSearch } from "./_filters.comp";
import { readBlogSearchParams } from "./_search-params.util";
import { BlogCard } from "./card.comp";

type BlogIndexProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function blogPageHref(query: URLSearchParams, page: number): string {
  const next = new URLSearchParams(query);

  if (page <= 1) next.delete("page");
  else next.set("page", String(page));
  const search = next.toString();

  return search ? `/blogs?${search}` : "/blogs";
}

async function BlogIndexContent({ searchParams }: BlogIndexProps) {
  const { category, page, q } = readBlogSearchParams(await searchParams);
  const [result, categories] = await Promise.all([
    getArticles(page, 13, category, q),
    getArticleCategories(),
  ]);
  const [featured, ...articles] = result.items;
  const query = new URLSearchParams();

  if (category) query.set("category", category);
  if (q) query.set("q", q);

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
              راهنمای انتخاب فرم و جنس کلاه، نکته‌های نگهداری و تازه‌های فروشگاه.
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
          hrefFor={(page) => blogPageHref(query, page)}
          totalPages={result.totalPages}
        />
      </section>
    </div>
  );
}

export function BlogIndexPage(props: BlogIndexProps) {
  return (
    <Suspense fallback={<div className="page-state-min-height" />}>
      <BlogIndexContent {...props} />
    </Suspense>
  );
}
