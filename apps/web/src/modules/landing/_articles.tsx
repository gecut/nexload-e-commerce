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
      className="bg-surface-secondary/35 border-border/50 border-y py-16 sm:py-20 md:py-24"
      id="articles"
    >
      {/* Editorial Header (Minimal, Balanced, Centered, No Badge) */}
      <div className="site-container">
        <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10 md:mb-12">
          <h2
            className="text-foreground text-xl font-bold tracking-tight sm:text-2xl md:text-3xl"
            id="latest-articles-heading"
          >
            خواندنی‌ها و راهنمای استایل
          </h2>
          <p className="text-foreground/70 mt-2.5 text-xs font-normal leading-relaxed sm:text-sm md:text-base">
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
        <div className="mt-10 flex justify-center sm:mt-12 md:mt-16">
          <Link
            className="group border-border bg-surface text-foreground hover:border-foreground/20 hover:bg-surface-secondary shadow-xs inline-flex items-center gap-2.5 rounded-full border px-8 py-3.5 text-sm font-semibold transition-all duration-300 hover:shadow-sm active:scale-[0.98] sm:text-base"
            href="/blogs"
          >
            <span>مشاهده همه مقاله‌ها و راهنماها</span>
            <ArrowLeftIcon className="size-4.5 transition-transform duration-300 motion-safe:group-hover:-translate-x-1 sm:size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
