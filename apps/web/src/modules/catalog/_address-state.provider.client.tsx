"use client";

import type { ReactNode } from "react";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { type CatalogState, readCatalogAddress } from "./_state.util";

type AddressStateProps = { children: (applied: CatalogState) => ReactNode };

function WithQuery({ children }: AddressStateProps) {
  return children(readCatalogAddress(usePathname(), useSearchParams()));
}

function WithoutQuery({ children }: AddressStateProps) {
  return children(readCatalogAddress(usePathname(), new URLSearchParams()));
}

/**
 * The state of the listing from the address alone, for the parts that stay while the pages of the listing change. A stored
 * page has no query, so its HTML holds the state of the path; `/shop/results` gets the right one with its request.
 */
export function AddressState({ children }: AddressStateProps) {
  return (
    <Suspense fallback={<WithoutQuery>{children}</WithoutQuery>}>
      <WithQuery>{children}</WithQuery>
    </Suspense>
  );
}
