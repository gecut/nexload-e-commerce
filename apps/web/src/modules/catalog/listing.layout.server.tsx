import type { ReactNode } from "react";

import { Suspense } from "react";

import { ListingPlaceProvider } from "./_listing-place.provider.client";
import { ShopPageSkeleton } from "./_shop.skeleton";

/**
 * Around every page of the listing. The boundary stands here and not in the pages: a visitor who comes from elsewhere sees
 * the frame of the listing at once, and one who presses a filter keeps the old results until the new ones are there.
 */
export function ListingLayout({ children }: { children: ReactNode }) {
  return (
    <ListingPlaceProvider>
      <Suspense fallback={<ShopPageSkeleton />}>{children}</Suspense>
    </ListingPlaceProvider>
  );
}
