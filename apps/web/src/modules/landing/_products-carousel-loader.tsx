"use client";

import dynamic from "next/dynamic";

import type { LandingData } from "./_types";

import { ProductsCarouselSkeleton } from "./_products-carousel-skeleton";

const ProductsCarousel = dynamic(
  () => import("./_products-carousel").then((mod) => mod.ProductsCarousel),
  {
    loading: () => <ProductsCarouselSkeleton />,
    ssr: false,
  },
);

export function LazyProductsCarousel({
  products,
}: {
  products: LandingData["featuredProducts"];
}) {
  return <ProductsCarousel products={products} />;
}
