import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ContentPage } from "@/modules/content";
import { getContentPage } from "@/modules/content/server";
import { contentPageSeo, getSeoSite } from "@/shared/lib/seo.server";

type ContentRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ContentRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getContentPage(slug);

  if (!page) return {};

  return contentPageSeo({ ...page, id: page.slug, path: `/${page.slug}` }, await getSeoSite()).metadata;
}

export default async function ContentRoute({ params }: ContentRouteProps) {
  const { slug } = await params;
  const page = await getContentPage(slug);

  if (!page) notFound();

  return <ContentPage content={page.content} title={page.title} />;
}
