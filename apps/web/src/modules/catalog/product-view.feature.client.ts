"use client";

import { useVisitEvent } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

/** Counts one view of the product, sold out or not. */
export function useProductView(productId: AwaitedProduct["id"]): void {
  useVisitEvent({ name: "view-product", productId });
}
