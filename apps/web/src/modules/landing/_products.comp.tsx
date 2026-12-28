import { cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { ProductCard, SectionHeader } from "@/shared/ui";

import type { HomeSection } from "./_composition.util";
import type { LandingData } from "./_data.types";

import { ProductsCarousel } from "./_products-carousel.comp.client";

type FeaturedProductsSectionProps = {
  /** Space outside the section; the page sets it, because it depends on the neighbours. */
  className?: string;
  products: LandingData["featuredProducts"];
  variant: Extract<HomeSection, { key: "products" }>["variant"];
};

type ProductListProps = Pick<FeaturedProductsSectionProps, "products">;

function ProductsHeader({ tone }: { tone: "default" | "inverse" }) {
  return (
    <SectionHeader
      actions={
        <Link
          className={cn(
            "min-h-control-sm inline-flex items-center gap-2 font-semibold",
            tone === "default" && "text-accent",
          )}
          href="/shop"
        >
          همه محصولات
          <ArrowLeft className="size-5" />
        </Link>
      }
      description="تازه‌ترین مدل‌های فروشگاه؛ قیمت هر پلهٔ تعداد در صفحهٔ هر محصول."
      id="featured-products-heading"
      title="چه مدل‌هایی تازه رسیده؟"
      tone={tone}
    />
  );
}

function ProductRow({ products }: ProductListProps) {
  return (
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
  );
}

/** Two columns, then four: the eight newest products fill every row at both. */
function ProductRows({ products }: ProductListProps) {
  return (
    <ul className="mt-block grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} titleAs="h3" />
        </li>
      ))}
    </ul>
  );
}

/** The newest products: one row on a full-width blue band, or rows of cards on the white page. */
export function FeaturedProductsSection({
  className,
  products,
  variant,
}: FeaturedProductsSectionProps) {
  if (products.length === 0) return null;

  return match(variant)
    .with("band", () => (
      <section
        aria-labelledby="featured-products-heading"
        className={cn(
          "bg-accent text-accent-foreground space-y-block py-section scroll-mt-header",
          className,
        )}
        id="products"
      >
        <div className="site-container">
          <ProductsHeader tone="inverse" />
        </div>
        <ProductRow products={products} />
      </section>
    ))
    .with("grid", () => (
      <section
        aria-labelledby="featured-products-heading"
        className={cn("site-container py-section scroll-mt-header", className)}
        id="products"
      >
        <ProductsHeader tone="default" />
        <ProductRows products={products} />
      </section>
    ))
    .exhaustive();
}
