import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { LegalPage } from "@/modules/content";
import { getLegalPage } from "@/modules/content/server";
import { contentPageSeo, getSeoSite } from "@/shared/lib/seo.server";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPage("returns");

  if (!page) return {};

  return contentPageSeo({ ...page, id: page.key, path: "/returns" }, await getSeoSite()).metadata;
}

export default async function ReturnsRoute() {
  const page = await getLegalPage("returns");

  if (!page) notFound();

  return <LegalPage content={page.content} title={page.title} updatedOn={page.updatedOn} />;
}
