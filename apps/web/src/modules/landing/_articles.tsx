import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { BlogCard } from "@/modules/blog";

import type { LandingData } from "./_types";

import { ArticlesCarousel } from "./_articles-carousel";

type LatestArticlesSectionProps = {
  articles: LandingData["latestArticles"];
};

export function LatestArticlesSection({
  articles,
}: LatestArticlesSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="latest-articles-heading"
      className="bg-surface-secondary/35 border-border/50 border-y space-y-block py-section"
      id="articles"
    >
      {/* Editorial Header (Minimal, Balanced, Centered, No Badge) */}
      <div className="site-container">
        <div className="mx-auto max-w-xl text-center">
          <h2
            className="text-foreground type-page-title tracking-tight"
            id="latest-articles-heading"
          >
            خواندنی‌ها و راهنمای استایل
          </h2>
          <p className="text-muted mt-2.5 type-body font-normal">
            راهنمای کاربردی انتخاب فرم کلاه، هماهنگی با فرم صورت و نکات نگهداری
            برای داشتن استایلی متناسب و ماندگار.
          </p>
        </div>
      </div>

      {/* Full-width Carousel with Edge Progressive Blur */}
      <ArticlesCarousel>
        {articles.map((article) => (
          <li
            key={article.id}
            className="me-5 w-[74vw] max-w-[74vw] shrink-0 sm:me-6 sm:w-86 md:me-7 md:w-94 lg:w-102 xl:w-108"
          >
            <BlogCard article={article} />
          </li>
        ))}
      </ArticlesCarousel>

      {/* Editorial Understated CTA to Blog */}
      <div className="site-container">
        <div className="flex justify-center">
          <Link
            className="group border-border bg-surface text-foreground hover:border-foreground/20 hover:bg-surface-secondary shadow-surface inline-flex items-center gap-2.5 rounded-full border px-8 py-3.5 type-body font-semibold transition-all duration-base hover:shadow-raised active:scale-[0.98]"
            href="/blogs"
          >
            <span>مشاهده همه مقاله‌ها و راهنماها</span>
            <ArrowLeftIcon className="size-4.5 transition-transform duration-base motion-safe:group-hover:-translate-x-1 sm:size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
