import Link from "next/link";

import { ProductCard } from "@/shared/ui/product-card";

import type { AwaitedCatalog, AwaitedProduct } from "./types";

type RelatedProductsProps = {
  category?: AwaitedProduct["categories"][number];
  products: AwaitedCatalog["items"];
};

export function RelatedProducts({ category, products }: RelatedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="related-products-title"
      className="mt-12 grid gap-6 border-t border-border/80 pt-10 md:mt-16 md:pt-14"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="type-page-title"
          id="related-products-title"
        >
          محصولات مرتبط
        </h2>
        <Link
          className="text-accent inline-flex min-h-11 items-center type-body font-semibold"
          href={category ? `/shop/c/${category.slug}` : "/shop"}
        >
          مشاهده همه
        </Link>
      </header>
      <ul className="-mx-4 flex snap-x snap-proximity gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 xl:grid-cols-4">
        {products.map((product) => (
          <li
            key={String(product.id)}
            className="relative carousel-slide-width max-w-80 min-w-0 shrink-0 snap-start sm:w-auto sm:max-w-none"
          >
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
