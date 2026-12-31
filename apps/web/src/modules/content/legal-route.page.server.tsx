import "server-only";

import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { contentPageMetadata, getSeoSite, skipInBuild } from "@/shared/lib/server";
import { RouteLoading } from "@/shared/ui";

import type { LegalPageKey } from "./site-chrome.types";

import { getLegalPage } from "./cms-reads.service.server";
import { ContentPage } from "./document.page";
import { legalPagePath } from "./legal-page-path.util";

// A legal route file names only its key; metadata and rendering come from here.
export function createLegalRoute(key: LegalPageKey) {
  async function generateMetadata(): Promise<Metadata> {
    await skipInBuild();
    const page = await getLegalPage(key);

    if (!page) return {};

    return contentPageMetadata({ ...page, id: page.key, path: legalPagePath(key) }, await getSeoSite());
  }

  async function LegalRouteBody() {
    await skipInBuild();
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
