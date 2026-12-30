"use client";

import type { AwaitedProduct } from "./awaited.types";

import { useProductView } from "./product-view.feature.client";

/** Counts one view of the product, sold out or not. It draws nothing. */
export function ProductView({ productId }: { productId: AwaitedProduct["id"] }) {
  useProductView(productId);

  return null;
}
