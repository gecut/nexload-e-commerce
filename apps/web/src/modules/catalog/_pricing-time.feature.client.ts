"use client";

import { usePassedMoment } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

/**
 * The moment the prices of the product page are for: the server's own time on the first render, then the start or end of
 * a sale as soon as the visitor's clock passes it. The page renders again only at those moments.
 */
export function usePricingTime(product: Pick<AwaitedProduct, "asOf" | "variants">): Date {
  const passed = usePassedMoment(
    product.variants.flatMap(({ sale }) => (sale === null ? [] : [sale.startsAt, sale.endsAt])),
  );

  return new Date(Math.max(Date.parse(product.asOf), passed));
}
