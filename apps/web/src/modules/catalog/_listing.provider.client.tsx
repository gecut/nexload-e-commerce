"use client";

import type { ReactNode } from "react";

import { useLayoutEffect } from "react";

import type { CatalogAction, CatalogState } from "./_state.util";
import type { CatalogData } from "./listing.feature.client";

import { useListingNavigation } from "./_navigation.provider.client";
import { catalogHref, nextCatalogState } from "./_state.util";
import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./listing.feature.client";

type CatalogProviderProps = CatalogData & {
  /** The state of the address: from the server around the results, from the address itself around the filter panel. */
  applied: CatalogState;
  children: ReactNode;
};

/** Serves one part of the listing with its state, its data and the commands that change the address. */
export function CatalogProvider({ applied, children, ...data }: CatalogProviderProps) {
  const { asked, go, pending } = useListingNavigation();
  const filters = asked ?? applied;
  const href = (action: CatalogAction) => catalogHref(nextCatalogState(filters, action));
  const commit = (action: CatalogAction) => {
    const next = nextCatalogState(filters, action);

    if (catalogHref(next) !== catalogHref(filters)) go(next, { isNewPage: action.type === "page" });
  };

  return (
    <CatalogDataContext value={data}>
      <CatalogStatusContext value={{ filters, identity: catalogHref(applied), pending }}>
        <CatalogCommandsContext value={{ commit, href }}>
          {children}
        </CatalogCommandsContext>
      </CatalogStatusContext>
    </CatalogDataContext>
  );
}

/** Stands with the results and tells when those of an address are on the screen. */
export function ResultsArrival({ href }: { href: string }) {
  const { arrive } = useListingNavigation();

  useLayoutEffect(() => arrive(href));

  return null;
}
