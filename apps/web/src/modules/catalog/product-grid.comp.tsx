import type { ReactNode } from "react";

import { cn } from "@heroui/react";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";

import { EmptyState, LinkButton, ProductCard } from "@/shared/ui";

import type { AwaitedCatalog } from "./awaited.types";

/** The widest grid row: these cards sit in the first viewport, and one of their photos is the LCP. */
const preloadedCardCount = 4;

type ProductGridProps = {
  products: AwaitedCatalog["items"];
  /** The units the visitor plans to buy; the cards price that quantity. */
  quantity?: number;
  resetHref?: string;
  resetControl?: ReactNode;
};

export function ProductGrid({
  products,
  quantity,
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
        icon={<Magnifer className="size-8" />}
        title="محصولی پیدا نشد"
      />
    );
  }

  return (
    <ul
      className={cn(
        // The cards carry their own surface, so one even gap draws the grid; no extra row gap.
        "grid grid-cols-2 gap-3 @xl:gap-4",
        "@2xl:grid-cols-3 @4xl:grid-cols-4",
      )}
    >
      {products.map((product, index) => (
        <li key={String(product.id)} className="min-w-0">
          <ProductCard
            imagePreload={index < preloadedCardCount}
            product={product}
            quantity={quantity}
            titleAs="h3"
          />
        </li>
      ))}
    </ul>
  );
}
