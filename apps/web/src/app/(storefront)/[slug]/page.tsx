import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ContentPage } from "@/modules/content";
import { getContentPage } from "@/modules/content/server";
import { contentPageSeo, getSeoSite } from "@/shared/lib/seo.server";
import { RouteLoading } from "@/shared/ui/route-loading";

type ContentRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ContentRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getContentPage(slug);

  if (!page) return {};

  return contentPageSeo({ ...page, id: page.slug, path: `/${page.slug}` }, await getSeoSite());
}

// `params` is read inside `<Suspense>`, so a navigation to this route shows the fallback at once.
export default function ContentRoute({ params }: ContentRouteProps) {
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
