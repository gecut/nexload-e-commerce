import type { ReactNode } from "react";

import { cn } from "@heroui/react";

import { ProductCard } from "@/shared/ui";

import type { AwaitedCatalog } from "./awaited.types";

/** The first row of a phone, and one of its photos is the LCP. A wide screen finds the rest of its row in the HTML. */
const preloadedCardCount = 2;

type ProductGridProps = {
  /** Shown instead of the grid when there is no product. */
  empty: ReactNode;
  products: AwaitedCatalog["items"];
  /** The units the visitor plans to buy; the cards price that quantity. */
  quantity?: number;
};

export function ProductGrid({ empty, products, quantity }: ProductGridProps) {
  if (products.length === 0) return empty;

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
