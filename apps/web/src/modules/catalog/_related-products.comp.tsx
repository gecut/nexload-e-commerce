import Link from "next/link";

import { ProductCard, SectionHeader } from "@/shared/ui";

import type { AwaitedCatalog, AwaitedProduct } from "./awaited.types";

type RelatedProductsProps = {
  category?: AwaitedProduct["categories"][number];
  products: AwaitedCatalog["items"];
};

export function RelatedProducts({ category, products }: RelatedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="related-products-title"
      className="mt-section grid gap-6"
    >
      <SectionHeader
        actions={
          <Link
            className="text-accent type-body inline-flex min-h-11 items-center font-semibold"
            href={category ? `/shop/c/${category.slug}` : "/shop"}
          >
            مشاهده همه
          </Link>
        }
        id="related-products-title"
        title="محصولات مرتبط"
      />
      <ul className="-mx-6 flex snap-x snap-proximity scroll-px-6 gap-4 overflow-x-auto px-6 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 xl:grid-cols-4">
        {products.map((product) => (
          <li
            key={String(product.id)}
            className="carousel-slide-width relative max-w-80 min-w-0 shrink-0 snap-start sm:w-auto sm:max-w-none"
          >
            <ProductCard product={product} titleAs="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}
