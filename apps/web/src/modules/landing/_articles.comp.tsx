import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { BlogCard } from "@/modules/articles";
import { SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { ArticlesCarousel } from "./_articles-carousel.comp.client";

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
      className="space-y-block py-section"
      id="articles"
    >
      <div className="site-container">
        <SectionHeader
          actions={
            <Link
              className="text-accent min-h-control-sm inline-flex items-center gap-2 font-semibold"
              href="/blogs"
            >
              همه مقاله‌ها
              <ArrowLeft className="size-5" />
            </Link>
          }
          description="فرم کلاه مناسب صورت، انتخاب جنس و نکته‌های نگهداری."
          id="latest-articles-heading"
          title="چطور کلاه مناسب را انتخاب و نگهداری کنیم؟"
        />
      </div>

      <ArticlesCarousel>
        {articles.map((article) => (
          <li
            key={article.id}
            className="carousel-slide-width me-5 shrink-0 sm:me-6 sm:w-86 md:me-7 md:w-94 lg:w-102 xl:w-108"
          >
            <BlogCard article={article} />
          </li>
        ))}
      </ArticlesCarousel>
    </section>
  );
}
