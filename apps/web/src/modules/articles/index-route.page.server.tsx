import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BRAND_NAME, formatNumber, readPageParam } from "@/shared/lib";
import { skipInBuild } from "@/shared/lib/server";

import { BlogListSkeleton } from "./_list.skeleton";
import { blogHref, readBlogSearchParams } from "./_search-params.util";
import { BlogListPage } from "./list.page.server";

type BlogIndexProps = { params: Promise<{ page?: string }> };
type BlogResultsProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function blogMetadata(page: number): Metadata {
  return {
    alternates: { canonical: blogHref({ page }) },
    description: `راهنماها و مقاله‌های ${BRAND_NAME} برای انتخاب، نگهداری و خرید بهتر.`,
    title: page > 1 ? `مجله ${BRAND_NAME} - صفحه ${formatNumber(page)}` : `مجله ${BRAND_NAME}`,
  };
}

export async function generateBlogIndexRouteMetadata({ params }: BlogIndexProps): Promise<Metadata> {
  return blogMetadata(readPageParam((await params).page) ?? 1);
}

async function BlogIndex({ params }: BlogIndexProps) {
  const page = readPageParam((await params).page);

  if (page === null) notFound();
  await skipInBuild();

  return <BlogListPage applied={{ page }} />;
}

/** `/blogs` and `/blogs/page/<n>`. */
export function BlogIndexRoutePage(props: BlogIndexProps) {
  return (
    <Suspense fallback={<BlogListSkeleton />}>
      <BlogIndex {...props} />
    </Suspense>
  );
}

export const blogResultsMetadata: Metadata = { ...blogMetadata(1), robots: { follow: true, index: false } };

async function BlogResults({ searchParams }: BlogResultsProps) {
  return <BlogListPage applied={readBlogSearchParams(await searchParams)} isResults />;
}

/** `/blogs/results`: every filtered or searched view, rendered for each request. */
export function BlogResultsRoutePage(props: BlogResultsProps) {
  return (
    <Suspense fallback={<BlogListSkeleton />}>
      <BlogResults {...props} />
    </Suspense>
  );
}
