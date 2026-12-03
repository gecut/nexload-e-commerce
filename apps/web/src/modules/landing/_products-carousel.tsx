"use client";

import { ProductCard } from "@/shared/ui/product-card";

import type { LandingData } from "./_types";

import { BleedCarousel } from "./_bleed-carousel";

type ProductsCarouselProps = {
  products: LandingData["featuredProducts"];
};

export function ProductsCarousel({ products }: ProductsCarouselProps) {
  return (
    <BleedCarousel
      ariaLabel="اسلایدر محصولات منتخب"
      autoplayDelay={3500}
      counterClassName="bg-accent-foreground/10 text-accent-foreground/80"
      items={products}
      keyExtractor={(product) => String(product.id)}
      loop={true}
      renderItem={(product) => (
        <div className="text-foreground">
          <ProductCard product={product} titleAs="h3" />
        </div>
      )}
      slideClassName="w-[74vw] max-w-[74vw] sm:w-[17.5rem] md:w-[19.5rem] lg:w-[21rem] xl:w-[22rem]"
      spacingClassName="me-4 sm:me-5 md:me-6"
      stopOnInteraction={false}
    />
  );
}
