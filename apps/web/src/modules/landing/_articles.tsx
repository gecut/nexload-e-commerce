import Link from "next/link";

import { BlogCard } from "@/modules/blog";
import { ArrowLeftIcon } from "@/shared/ui/icons";

import type { LandingData } from "./_types";

type LatestArticlesSectionProps = { articles: LandingData["latestArticles"] };

export function LatestArticlesSection({
  articles,
}: LatestArticlesSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section className="site-container mb-28 border-y py-14">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-3xl font-black md:text-4xl">
          راهنماهایی برای انتخاب بهتر
        </h2>
        <Link
          className="text-accent inline-flex items-center gap-2 font-black"
          href="/blogs"
        >
          همه مقاله‌ها
          <ArrowLeftIcon className="size-5" />
        </Link>
      </div>
      <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">
        {articles.slice(0, 3).map((article) => (
          <BlogCard key={String(article.id)} article={article} />
        ))}
      </div>
    </section>
  );
}
