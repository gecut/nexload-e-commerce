"use client";

import { useVisitEvent } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

/** Counts one view of the product, sold out or not. It draws nothing. */
export function ProductView({ productId }: { productId: AwaitedProduct["id"] }) {
  useVisitEvent({ name: "view-product", productId });

  return null;
}
