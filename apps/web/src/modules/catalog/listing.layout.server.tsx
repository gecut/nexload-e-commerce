import type { ReactNode } from "react";

import { Suspense } from "react";

import { isProductionBuild } from "@/shared/lib/server";

import { ListingHeading } from "./_heading.comp.client";
import { ListingNavigationProvider } from "./_navigation.provider.client";
import { ListingPanel } from "./_panel.comp.client";
import { ListingHeadingSkeleton, ListingPanelSkeleton, ListingResultsSkeleton } from "./_shop.skeleton";
import { getCatalogFacets } from "./storefront.service.server";

// `next build` reaches no CMS. What it leaves out here stands in the image until the first render of the running server.
async function Heading() {
  const categories = isProductionBuild() ? [] : (await getCatalogFacets()).categories;

  return <ListingHeading categories={categories} />;
}

async function Panel() {
  return isProductionBuild() ? <ListingPanelSkeleton /> : <ListingPanel facets={await getCatalogFacets()} />;
}

/**
 * Around every page of the listing: the title, the filters, and a place for the results. A visitor who comes from elsewhere
 * sees the frame at once. One who presses a filter keeps the old results until the new ones are there, because the boundary
 * stands here and not in the pages.
 */
export function ListingLayout({ children }: { children: ReactNode }) {
  return (
    <ListingNavigationProvider>
      <div className="site-container pt-header-clear pb-section">
        <Suspense fallback={<ListingHeadingSkeleton />}>
          <Heading />
        </Suspense>
        <div className="mt-8 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <Suspense fallback={<ListingPanelSkeleton />}>
            <Panel />
          </Suspense>
          <Suspense fallback={<ListingResultsSkeleton />}>{children}</Suspense>
        </div>
      </div>
    </ListingNavigationProvider>
  );
}
