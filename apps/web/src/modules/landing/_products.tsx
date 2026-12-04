import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { ProductCard } from "@/shared/ui/product-card";

import type { LandingData } from "./_types";

import { ProductsCarousel } from "./_products-carousel";

type FeaturedProductsSectionProps = {
  products: LandingData["featuredProducts"];
};

export function FeaturedProductsSection({
  products,
}: FeaturedProductsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="bg-accent text-accent-foreground py-16 sm:py-20 md:py-24"
      id="products"
    >
      {/* Centered Minimal Header */}
      <div className="site-container">
        <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10 md:mb-12">
          <h2
            className="text-xl font-bold tracking-tight sm:text-2xl md:text-3xl"
            id="featured-products-heading"
          >
            محصولات منتخب
          </h2>
          <p className="text-accent-foreground/75 mt-2.5 text-xs font-normal leading-relaxed sm:text-sm md:text-base">
            مجموعه‌ای از محبوب‌ترین کلاه‌ها با کیفیت دوخت بالا و طراحی استاندارد،
            مناسب استایل روزمره و سفارش تکی یا تعدادی.
          </p>
        </div>
      </div>

      {/* Full-width Carousel with Edge Progressive Blur */}
      <ProductsCarousel>
        {products.map((product) => (
          <li
            key={product.id}
            className="text-foreground me-4 w-[74vw] max-w-[74vw] shrink-0 sm:me-5 sm:w-[17.5rem] md:me-6 md:w-[19.5rem] lg:w-[21rem] xl:w-[22rem]"
          >
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ProductsCarousel>

      {/* Smooth and Inviting CTA to Shop */}
      <div className="site-container">
        <div className="mt-10 flex justify-center sm:mt-12 md:mt-16">
          <Link
            className="group bg-accent-foreground text-accent shadow-black/10 inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-bold shadow-md transition-all duration-300 hover:scale-[1.02] hover:bg-accent-foreground/95 hover:shadow-lg active:scale-[0.98] sm:text-base"
            href="/shop"
          >
            <span>مشاهده همه محصولات فروشگاه</span>
            <ArrowLeftIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:-translate-x-1.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
