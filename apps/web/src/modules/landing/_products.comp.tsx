import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { ProductCard, SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { ProductsCarousel } from "./_products-carousel.comp.client";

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
      <div className="site-container">
        <SectionHeader
          actions={
            <Link
              className="min-h-control-sm inline-flex items-center gap-2 font-semibold"
              href="/shop"
            >
              همه محصولات
              <ArrowLeft className="size-5" />
            </Link>
          }
          description="تازه‌ترین مدل‌های فروشگاه؛ قیمت هر پلهٔ تعداد در صفحهٔ هر محصول."
          id="featured-products-heading"
          title="چه مدل‌هایی تازه رسیده؟"
          tone="inverse"
        />
      </div>

      <ProductsCarousel>
        {products.map((product) => (
          <li
            key={product.id}
            className="text-foreground product-slide-width me-3 shrink-0 sm:me-4 sm:w-52 md:w-56 lg:me-5 lg:w-60 xl:w-64"
          >
            <ProductCard product={product} surface="raised" titleAs="h3" />
          </li>
        ))}
      </ProductsCarousel>
    </section>
  );
}
