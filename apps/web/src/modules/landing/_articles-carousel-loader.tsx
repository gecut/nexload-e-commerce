"use client";

import dynamic from "next/dynamic";

import { ArticlesCarouselSkeleton } from "./_articles-carousel-skeleton";

export const LazyArticlesCarousel = dynamic(
  () =>
    import("./_articles-carousel").then((mod) => ({
      default: mod.ArticlesCarousel,
    })),
  {
    loading: () => <ArticlesCarouselSkeleton />,
    ssr: false,
  },
);
