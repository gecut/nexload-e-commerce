import type { Metadata } from "next";

import { safeDecodeSlug } from "@/shared/lib";

import { categoryPageMetadata } from "./metadata.service.server";
import { ShopPage } from "./shop.page.server";

type CategoryPageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export async function generateCategoryRouteMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  return categoryPageMetadata(safeDecodeSlug(slug), query);
}

export async function CategoryRoutePage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;

  return <ShopPage categorySlug={safeDecodeSlug(slug)} pathname={`/shop/c/${slug}`} searchParams={searchParams} />;
}
