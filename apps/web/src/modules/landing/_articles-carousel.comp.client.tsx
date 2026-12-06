"use client";

import type { ReactNode } from "react";

import { BleedCarousel } from "./_bleed-carousel.comp.client";

type ArticlesCarouselProps = {
  children: ReactNode;
};

export function ArticlesCarousel({ children }: ArticlesCarouselProps) {
  return (
    <BleedCarousel
      ariaLabel="اسلایدر آخرین مقاله‌ها"
      autoplayDelay={5500}
      counterClassName="bg-foreground/5 text-muted"
      loop={true}
      stopOnInteraction={true}
    >
      {children}
    </BleedCarousel>
  );
}
