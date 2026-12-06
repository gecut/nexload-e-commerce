import "server-only";

import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { contentPageSeo, getSeoSite } from "@/shared/lib/server";
import { RouteLoading } from "@/shared/ui";

import type { LegalPageKey } from "./site-chrome.types";

import { getLegalPage } from "./cms-reads.service.server";
import { ContentPage } from "./document.page";
import { legalPagePath } from "./legal-page-path.util";

// A legal route file names only its key; metadata and rendering come from here.
// The CMS is read at request time (`connection()`), so `next build` needs no reachable CMS and the
// prerendered shell holds no fallback copy; `"use cache"` in `getLegalPage` still caches the read.
export function createLegalRoute(key: LegalPageKey) {
  async function generateMetadata(): Promise<Metadata> {
    await connection();
    const page = await getLegalPage(key);

    if (!page) return {};

    return contentPageSeo({ ...page, id: page.key, path: legalPagePath(key) }, await getSeoSite());
  }

  async function LegalRouteBody() {
    await connection();
    const page = await getLegalPage(key);

    if (!page) notFound();

    return <ContentPage content={page.content} title={page.title} updatedOn={page.updatedOn} />;
  }

  function LegalRoute() {
    return (
      <Suspense fallback={<RouteLoading />}>
        <LegalRouteBody />
      </Suspense>
    );
  }

  return { generateMetadata, LegalRoute };
}
