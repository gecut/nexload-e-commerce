import type { Metadata } from "next";

import { safeDecodeSlug } from "@/shared/lib";

import { categoryPageMetadata } from "./metadata.service.server";
import { ShopPage } from "./shop.page.server";

type CategoryPagedProps = {
  params: Promise<{ page: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export async function generateCategoryPagedRouteMetadata({ params, searchParams }: CategoryPagedProps): Promise<Metadata> {
  const [route, query] = await Promise.all([params, searchParams]);

  return categoryPageMetadata(safeDecodeSlug(route.slug), query, route.page);
}

export async function CategoryPagedRoutePage({ params, searchParams }: CategoryPagedProps) {
  const route = await params;
  const incoming = await searchParams;

  return (
    <ShopPage
      categorySlug={safeDecodeSlug(route.slug)}
      pathname={`/shop/c/${route.slug}`}
      searchParams={Promise.resolve({ ...incoming, page: route.page, })}
    />
  );
}
