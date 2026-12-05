import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { Suspense } from "react";

import { getArticleCategories, getArticles } from "@/modules/content/server";
import { BRAND_NAME } from "@/shared/config/labels";
import { siteAssets } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { SectionHeader } from "@/shared/ui/section-header";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { BlogEmptyState } from "./_blog-empty-state";
import { BlogFilters } from "./_blog-filters";
import { readBlogSearchParams } from "./_blog-search-params";
import { BlogCard } from "./blog-card";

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

  return (
    <div className="pb-20">
      <div className="hero-min-height bg-surface pb-section pt-header-clear text-surface-foreground relative flex items-center overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:2rem_2rem] opacity-[0.045]"
        />
        <div className="site-container gap-block relative grid items-center md:grid-cols-[1fr_20rem]">
          <div className="gap-block grid min-w-0">
            <PageHeader
              description="مقاله‌های کاربردی فروشگاه از محتوای منتشرشده در CMS؛ برای انتخاب آگاهانه‌تر و استفاده بهتر از محصول."
              eyebrow={`مجله ${BRAND_NAME}`}
              title="راهنمای انتخاب، نگهداری و شناخت بهتر کلاه"
            />
            <BlogFilters activeCategory={category} categories={categories} query={q} />
          </div>
          <div className="relative hidden aspect-square md:block">
            <Image
              alt=""
              className="object-contain"
              fill
              sizes="20rem"
              src={siteAssets.blogHero}
            />
          </div>
        </div>
      </div>

      <div className="site-container relative -mt-16">
        {featured ? (
          <article className="group rounded-card bg-background shadow-raised overflow-hidden border p-4">
            <Link
              className="grid gap-6 md:grid-cols-[minmax(18rem,.9fr)_1.1fr] md:items-center"
              href={`/blogs/${featured.slug}`}
            >
              <div className="rounded-card bg-overlay relative aspect-[16/10] overflow-hidden">
                <CdnImage
                  allowRetry={false}
                  alt={featured.featuredImage?.alt ?? featured.title}
                  className="duration-slow object-cover transition-transform motion-safe:group-hover:scale-[1.025]"
                  fallbackType="article"
                  fill
                  media={featured.featuredImage}
                  preload
                  sizes="(max-width: 767px) 100vw, 45vw"
                  variant="large"
                />
              </div>
              <div className="px-2 pb-3 md:pe-8">
                <div className="type-label flex flex-wrap gap-2">
                  <span className="bg-surface text-surface-foreground rounded-full px-3 py-1.5">
                    پیشنهاد سردبیر
                  </span>
                  <span className="bg-accent/8 text-accent rounded-full px-3 py-1.5">
                    {featured.category.title}
                  </span>
                </div>
                <h2 className="type-page-title mt-5">{featured.title}</h2>
                <p className="type-body text-muted mt-3 line-clamp-3">
                  {featured.excerpt}
                </p>
                <span className="text-accent mt-6 inline-flex items-center gap-2 font-semibold">
                  مطالعه مقاله
                  <ArrowLeftIcon className="size-5" />
                </span>
              </div>
            </Link>
          </article>
        ) : (
          <BlogEmptyState filtered={category !== undefined || q !== undefined} />
        )}

        {articles.length > 0 ? (
          <section aria-labelledby="latest-articles" className="mt-16">
            <SectionHeader
              actions={
                <span className="type-caption text-muted">
                  {formatNumber(result.totalItems)} مقاله
                </span>
              }
              className="mb-8 border-b pb-4"
              id="latest-articles"
              title="تازه‌ترین مقاله‌ها"
            />
            <div className="gap-y-block grid gap-x-7 md:grid-cols-2 xl:grid-cols-3">
              {articles.map((article) => (
                <BlogCard key={String(article.id)} article={article} />
              ))}
            </div>
          </section>
        ) : null}
        <Pagination
          className="mt-10"
          currentPage={result.page}
          hrefFor={(page) => blogPageHref(query, page)}
          totalPages={result.totalPages}
        />
      </div>
    </div>
  );
}

export function BlogIndexPage(props: BlogIndexProps) {
  return (
    <Suspense fallback={<div className="page-state-min-height bg-surface" />}>
      <BlogIndexContent {...props} />
    </Suspense>
  );
}
