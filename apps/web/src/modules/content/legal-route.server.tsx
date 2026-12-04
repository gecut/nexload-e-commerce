import "server-only";

import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { contentPageSeo, getSeoSite } from "@/shared/lib/seo.server";

import type { LegalPageKey } from "./content-types";

import { ContentPage } from "./content-page";
import { getLegalPage } from "./content.server";
import { legalPagePath } from "./legal-page-path";

// A legal route file names only its key; metadata and rendering come from here.
export function createLegalRoute(key: LegalPageKey) {
  async function generateMetadata(): Promise<Metadata> {
    const page = await getLegalPage(key);

    if (!page) return {};

    return contentPageSeo({ ...page, id: page.key, path: legalPagePath(key) }, await getSeoSite());
  }

  async function LegalRoute() {
    const page = await getLegalPage(key);

    if (!page) notFound();

    return <ContentPage content={page.content} title={page.title} updatedOn={page.updatedOn} />;
  }

  return { generateMetadata, LegalRoute };
}
