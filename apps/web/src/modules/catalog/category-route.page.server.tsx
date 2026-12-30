import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { isPossibleSlug, readPageParam, safeDecodeSlug } from "@/shared/lib";

import { wholeShop } from "./_state.util";
import { ListingPage } from "./listing.page.server";
import { listingMetadata } from "./metadata.service.server";

type CategoryRouteProps = { params: Promise<{ page?: string; slug: string }> };

export async function generateCategoryRouteMetadata({ params }: CategoryRouteProps): Promise<Metadata> {
  const { page, slug } = await params;

  if (!isPossibleSlug(safeDecodeSlug(slug))) return {};

  return listingMetadata(wholeShop({ category: safeDecodeSlug(slug), page: readPageParam(page) ?? 1 }));
}

/** `/shop/c/<slug>` and `/shop/c/<slug>/page/<n>`. */
export async function CategoryRoutePage({ params }: CategoryRouteProps) {
  const { page: rawPage, slug } = await params;
  const page = readPageParam(rawPage);

  if (page === null || !isPossibleSlug(safeDecodeSlug(slug))) notFound();

  return <ListingPage applied={wholeShop({ category: safeDecodeSlug(slug), page })} />;
}
