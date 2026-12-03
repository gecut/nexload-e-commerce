import type { Metadata } from "next";

import { ShopPage } from "@/modules/shop";
import { categoryPageMetadata } from "@/modules/shop/server";

type CategoryPageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export async function generateMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  return categoryPageMetadata(slug, query);
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  return <ShopPage categorySlug={decodedSlug} pathname={`/shop/c/${slug}`} searchParams={searchParams} />;
}
