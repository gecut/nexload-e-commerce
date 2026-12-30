import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { readPageParam } from "@/shared/lib";
import { skipInBuild } from "@/shared/lib/server";

import { wholeShop } from "./_state.util";
import { ListingPage } from "./listing.page.server";
import { listingMetadata } from "./metadata.service.server";

type ShopRouteProps = { params: Promise<{ page?: string }> };

export async function generateShopRouteMetadata({ params }: ShopRouteProps): Promise<Metadata> {
  return listingMetadata(wholeShop({ page: readPageParam((await params).page) ?? 1 }));
}

/** `/shop` and `/shop/page/<n>`. */
export async function ShopRoutePage({ params }: ShopRouteProps) {
  const page = readPageParam((await params).page);

  if (page === null) notFound();
  await skipInBuild();

  return <ListingPage applied={wholeShop({ page })} />;
}
