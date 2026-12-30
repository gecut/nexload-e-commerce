"use client";

import type { ReactNode } from "react";

import { useState } from "react";

import { createListingPlace, ListingPlaceContext } from "./_listing-place.hook.client";

/** Lives as long as the visitor stays in the listing, across its pages. */
export function ListingPlaceProvider({ children }: { children: ReactNode }) {
  const [place] = useState(createListingPlace);

  return <ListingPlaceContext value={place}>{children}</ListingPlaceContext>;
}
