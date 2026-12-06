import type { Metadata } from "next";

import { ShopPage } from "@/modules/catalog";
import { categoryPageMetadata } from "@/modules/catalog/server";
import { safeDecodeSlug } from "@/shared/lib";

type CategoryPagedProps = {
  params: Promise<{ page: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export async function generateMetadata({ params, searchParams }: CategoryPagedProps): Promise<Metadata> {
  const [route, query] = await Promise.all([params, searchParams]);

  return categoryPageMetadata(safeDecodeSlug(route.slug), query, route.page);
}

export default async function CategoryPaged({ params, searchParams }: CategoryPagedProps) {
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
