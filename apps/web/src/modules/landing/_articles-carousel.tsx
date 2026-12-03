"use client";

import { BlogCard } from "@/modules/blog";

import type { LandingData } from "./_types";

import { BleedCarousel } from "./_bleed-carousel";

type ArticlesCarouselProps = {
  articles: LandingData["latestArticles"];
};

export function ArticlesCarousel({ articles }: ArticlesCarouselProps) {
  return (
    <BleedCarousel
      ariaLabel="اسلایدر آخرین مقاله‌ها"
      autoplayDelay={5500}
      counterClassName="bg-foreground/5 text-foreground/70"
      items={articles}
      keyExtractor={(article) => String(article.id)}
      loop={true}
      renderItem={(article) => <BlogCard article={article} />}
      slideClassName="w-[74vw] max-w-[74vw] sm:w-86 md:w-94 lg:w-102 xl:w-108"
      spacingClassName="me-5 sm:me-6 md:me-7"
      stopOnInteraction={true}
    />
  );
}
