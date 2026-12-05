import type { ReactNode } from "react";

import { cn } from "@heroui/react";
import { Magnifer as SearchIcon } from "@solar-icons/react-perf/category/search/Linear";

import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";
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
      <EmptyState
        action={
          resetControl ?? (
            <LinkButton href={resetHref} size="lg">
              مشاهده همه محصولات
            </LinkButton>
          )
        }
        className="min-h-80"
        description="فیلترها را تغییر دهید یا عبارت دیگری جست‌وجو کنید."
        icon={<SearchIcon className="size-8" />}
        title="محصولی پیدا نشد"
      />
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
