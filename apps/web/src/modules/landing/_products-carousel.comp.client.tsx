"use client";

import type { ReactNode } from "react";

import { BleedCarousel } from "./_bleed-carousel.comp.client";

type ProductsCarouselProps = {
  children: ReactNode;
};

export function ProductsCarousel({ children }: ProductsCarouselProps) {
  return (
    <BleedCarousel
      ariaLabel="اسلایدر محصولات منتخب"
      autoplayDelay={3500}
      counterClassName="bg-accent-foreground/10 text-accent-foreground"
      loop={true}
      stopOnInteraction={false}
    >
      {children}
    </BleedCarousel>
  );
}
