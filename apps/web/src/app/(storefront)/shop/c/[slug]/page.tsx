import type { Metadata } from "next";

import { ShopPage } from "@/modules/shop";
import { categoryPageMetadata, safeDecodeSlug } from "@/modules/shop/server";

type CategoryPageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export async function generateMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  return categoryPageMetadata(safeDecodeSlug(slug), query);
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;

  return <ShopPage categorySlug={safeDecodeSlug(slug)} pathname={`/shop/c/${slug}`} searchParams={searchParams} />;
}
