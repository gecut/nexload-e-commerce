import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { BlogCard } from "@/modules/articles";
import { SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { ArticlesCarousel } from "./_articles-carousel.comp.client";

type LatestArticlesSectionProps = {
  articles: LandingData["latestArticles"];
  variant: Extract<HomeSection, { key: "articles" }>["variant"];
};

type ArticleListProps = Pick<LatestArticlesSectionProps, "articles">;

function ArticleRow({ articles }: ArticleListProps) {
  return (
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
  );
}

/** The columns of the magazine page. A phone shows three: six stacked cards would bury the sections below. */
function ArticleGrid({ articles }: ArticleListProps) {
  return (
    <ul className="site-container grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {articles.map((article) => (
        <li key={article.id} className="min-w-0 max-md:nth-[n+4]:hidden">
          <BlogCard article={article} />
        </li>
      ))}
    </ul>
  );
}

export function LatestArticlesSection({
  articles,
  variant,
}: LatestArticlesSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="latest-articles-heading"
      className="space-y-block py-section scroll-mt-header"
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

      {match(variant)
        .with("carousel", () => <ArticleRow articles={articles} />)
        .with("grid", () => <ArticleGrid articles={articles} />)
        .exhaustive()}
    </section>
  );
}
