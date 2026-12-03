import type { ReactNode } from "react";

import { cn } from "@heroui/react";
import { Magnifer as SearchIcon } from "@solar-icons/react-perf/category/search/Linear";
import Link from "next/link";

import { ProductCard } from "@/shared/ui/product-card";

import type { AwaitedCatalog } from "./types";


type ProductGridProps = {
  products: AwaitedCatalog["items"];
  resetHref?: string;
  resetControl?: ReactNode;
};

export function ProductGrid({
  products,
  resetHref = "/shop",
  resetControl,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="bg-surface grid min-h-80 content-center justify-items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
        <SearchIcon className="text-muted mb-2 size-8" />
        <h3 className="text-lg font-bold">محصولی پیدا نشد</h3>
        <p className="text-foreground/60 mt-2 text-sm leading-7">
          فیلترها را تغییر دهید یا عبارت دیگری جست‌وجو کنید.
        </p>

        {resetControl ?? <Link
          className="rounded-field bg-accent text-accent-foreground mt-3 inline-flex min-h-12 items-center px-5 text-sm font-bold"
          href={resetHref}
        >
          مشاهده همه محصولات
        </Link>}
      </div>
    );
  }

  return (
    <ul
      className={cn(
        "grid grid-cols-1 gap-2 @md:gap-4 @xl:gap-6",
        "@sm:grid-cols-2 @2xl:grid-cols-3",
      )}
    >
      {products.map((product) => (
        <li key={String(product.id)} className="min-w-0">
          <ProductCard product={product} titleAs="h3" />
        </li>
      ))}
    </ul>
  );
}
