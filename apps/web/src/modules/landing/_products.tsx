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
      className="bg-accent text-accent-foreground space-y-block py-section"
      id="products"
    >
      {/* Centered Minimal Header */}
      <div className="site-container">
        <div className="mx-auto max-w-xl text-center">
          <h2
            className="type-page-title tracking-tight"
            id="featured-products-heading"
          >
            محصولات منتخب
          </h2>
          <p className="text-accent-foreground mt-2.5 type-body font-normal">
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
            className="text-foreground me-4 w-[74vw] max-w-[74vw] shrink-0 sm:me-5 sm:w-70 md:me-6 md:w-78 lg:w-84 xl:w-88"
          >
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ProductsCarousel>

      {/* Smooth and Inviting CTA to Shop */}
      <div className="site-container">
        <div className="flex justify-center">
          <Link
            className="group bg-accent-foreground text-accent inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 type-body font-semibold shadow-surface transition-all duration-base motion-safe:hover:scale-[1.02] hover:bg-accent-foreground/95 hover:shadow-raised active:scale-[0.98]"
            href="/shop"
          >
            <span>مشاهده همه محصولات فروشگاه</span>
            <ArrowLeftIcon className="size-5 transition-transform duration-base motion-safe:group-hover:-translate-x-1.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
