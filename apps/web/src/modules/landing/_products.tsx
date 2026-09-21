import Link from "next/link";

import { ArrowLeftIcon } from "@/shared/ui/icons";
import { ProductCard } from "@/shared/ui/product-card";

import type { LandingData } from "./_types";

type FeaturedProductsSectionProps = {
  products: LandingData["featuredProducts"];
};

export function FeaturedProductsSection({
  products,
}: FeaturedProductsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section
      className="bg-accent text-accent-foreground mb-28 py-20"
      id="products"
    >
      <div className="site-container">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-3xl font-black md:text-5xl">محصولات منتخب</h2>
          <Link
            className="inline-flex items-center gap-2 font-black"
            href="/shop"
          >
            مشاهده فروشگاه
            <ArrowLeftIcon className="size-5" />
          </Link>
        </div>

        <div className="hide-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-5 md:mx-0 md:grid md:grid-cols-2 md:px-0 xl:grid-cols-4">
          {products.map((product) => (
            <div
              key={String(product.id)}
              className="text-foreground w-[80vw] shrink-0 snap-start md:w-auto md:max-w-none"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
