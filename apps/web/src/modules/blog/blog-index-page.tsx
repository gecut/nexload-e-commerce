import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { Suspense } from "react";

import { getArticles } from "@/modules/content/server";
import { siteAssets } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { Pagination } from "@/shared/ui/pagination";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { BlogCard } from "./blog-card";


type BlogIndexProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

function blogPageHref(query: URLSearchParams, page: number): string {
  const next = new URLSearchParams(query);

  if (page <= 1) next.delete("page");
  else next.set("page", String(page));
  const search = next.toString();

  return search ? `/blogs?${search}` : "/blogs";
}

async function BlogIndexContent({ searchParams }: BlogIndexProps) {
  const params = await searchParams;
  const page = Math.max(1, Number(typeof params.page === "string" ? params.page : 1) || 1);
  const category = typeof params.category === "string" ? params.category : undefined;
  const result = await getArticles(page, 13, category);
  const [featured, ...articles] = result.items;
  const query = new URLSearchParams();

  if (category) query.set("category", category);

  return (
    <div className="pb-20">
      <header className="relative flex hero-min-height items-center overflow-hidden bg-surface pb-section pt-header-clear text-surface-foreground">
        <div aria-hidden className="absolute inset-0 opacity-[0.045] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:2rem_2rem]" />
        <div className="site-container relative grid items-center gap-block md:grid-cols-[1fr_20rem]">
          <div><span className="type-body font-semibold text-accent">مجله کلاهت‌باکس</span><h1 className="mt-3 max-w-3xl type-display text-balance">راهنمای انتخاب، نگهداری و شناخت بهتر کلاه</h1><p className="mt-5 max-w-2xl type-body text-muted">مقاله‌های کاربردی فروشگاه از محتوای منتشرشده در CMS؛ برای انتخاب آگاهانه‌تر و استفاده بهتر از محصول.</p></div>
          <div className="relative hidden aspect-square md:block"><Image alt="" className="object-contain" fill sizes="20rem" src={siteAssets.blogHero} /></div>
        </div>
      </header>

      <div className="site-container relative -mt-16">
        {featured ? (
          <article className="group overflow-hidden rounded-card border bg-background p-4 shadow-raised">
            <Link className="grid gap-6 md:grid-cols-[minmax(18rem,.9fr)_1.1fr] md:items-center" href={`/blogs/${featured.slug}`}>
              <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-overlay">
                <CdnImage
                  alt={featured.featuredImage?.alt ?? featured.title}
                  className="object-cover transition-transform duration-slow motion-safe:group-hover:scale-[1.025]"
                  fallbackType="article"
                  fill
                  media={featured.featuredImage}
                  preload
                  sizes="(max-width: 767px) 100vw, 45vw"
                  variant="large"
                />
              </div>
              <div className="px-2 pb-3 md:pe-8"><div className="flex flex-wrap gap-2 type-label"><span className="rounded-full bg-surface px-3 py-1.5 text-surface-foreground">پیشنهاد سردبیر</span><span className="rounded-full bg-accent/8 px-3 py-1.5 text-accent">{featured.category.title}</span></div><h2 className="mt-5 type-page-title">{featured.title}</h2><p className="mt-3 line-clamp-3 type-body text-muted">{featured.excerpt}</p><span className="mt-6 inline-flex items-center gap-2 font-semibold text-accent">مطالعه مقاله<ArrowLeftIcon className="size-5" /></span></div>
            </Link>
          </article>
        ) : (
          <div className="rounded-card border border-dashed bg-background p-12 text-center shadow-raised"><h2 className="type-page-title">مقاله‌ای برای نمایش وجود ندارد</h2><p className="mt-3 type-body text-muted">پس از انتشار محتوا در CMS، مقاله‌ها در این بخش نمایش داده می‌شوند.</p></div>
        )}

        {articles.length > 0 ? (
          <section aria-labelledby="latest-articles" className="mt-16"><div className="mb-8 flex items-end justify-between border-b pb-4"><h2 className="type-page-title" id="latest-articles">تازه‌ترین مقاله‌ها</h2><span className="type-caption text-muted">{formatNumber(result.totalItems)} مقاله</span></div><div className="grid gap-x-7 gap-y-block md:grid-cols-2 xl:grid-cols-3">{articles.map((article) => <BlogCard key={String(article.id)} article={article} />)}</div></section>
        ) : null}
        <Pagination className="mt-10" currentPage={result.page} hrefFor={(page) => blogPageHref(query, page)} totalPages={result.totalPages} />
      </div>
    </div>
  );
}

export function BlogIndexPage(props: BlogIndexProps) {
  return <Suspense fallback={<div className="page-state-min-height bg-surface" />}><BlogIndexContent {...props} /></Suspense>;
}
