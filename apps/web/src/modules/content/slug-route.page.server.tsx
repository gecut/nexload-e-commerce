import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { contentPageMetadata, getSeoSite } from "@/shared/lib/server";
import { RouteLoading } from "@/shared/ui";

import { getContentPage } from "./cms-reads.service.server";
import { ContentPage } from "./document.page";

type ContentRouteProps = { params: Promise<{ slug: string }> };

export async function generateContentSlugRouteMetadata({ params }: ContentRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getContentPage(slug);

  if (!page) return {};

  return contentPageMetadata({ ...page, id: page.slug, path: `/${page.slug}` }, await getSeoSite());
}

// `params` is read inside `<Suspense>`, so a navigation to this route shows the fallback at once.
export function ContentSlugRoutePage({ params }: ContentRouteProps) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <ContentRouteBody params={params} />
    </Suspense>
  );
}

async function ContentRouteBody({ params }: ContentRouteProps) {
  const { slug } = await params;
  const page = await getContentPage(slug);

  if (!page) notFound();

  return <ContentPage content={page.content} title={page.title} />;
}
