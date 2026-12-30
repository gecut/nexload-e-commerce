"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import type { CatalogData } from "./_context.hook.client";
import type { CatalogAction, CatalogState } from "./_state.util";

import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./_context.hook.client";
import { useListingPlace } from "./_listing-place.hook.client";
import { catalogHref, nextCatalogState } from "./_state.util";

type CatalogProviderProps = CatalogData & {
  applied: CatalogState;
  children: ReactNode;
};

/**
 * The state of the listing. The address is the only store: a press computes the next address and goes there. The controls
 * show the press at once, and a further press before the answer builds on it and replaces the navigation.
 */
export function CatalogProvider({ applied, children, ...data }: CatalogProviderProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filters, showFilters] = useOptimistic(applied);
  const identity = catalogHref(applied);
  const keepPlace = useListingPlace(identity);
  const href = (action: CatalogAction) => catalogHref(nextCatalogState(filters, action));
  const commit = (action: CatalogAction) => {
    const next = nextCatalogState(filters, action);
    const destination = catalogHref(next);

    if (destination === catalogHref(filters)) return;
    // Another page of the results starts at its first product. Any other change stays where the visitor pressed.
    const toTop = action.type === "page";

    if (!toTop) keepPlace(destination);
    startTransition(() => {
      showFilters(next);
      router.push(destination, { scroll: toTop });
    });
  };

  return (
    <CatalogDataContext value={data}>
      <CatalogStatusContext value={{ filters, identity, pending }}>
        <CatalogCommandsContext value={{ commit, href }}>
          {children}
        </CatalogCommandsContext>
      </CatalogStatusContext>
    </CatalogDataContext>
  );
}
