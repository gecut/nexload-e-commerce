"use client";

import { createContext, useContext } from "react";

import type { QuantityOption } from "./_quantity-options.util";
import type { CatalogAction, CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

import { reachedQuantity } from "./_quantity-options.util";

export type CatalogData = {
  facets: AwaitedCatalogFacets;
  /** The quantity thresholds of the listed products, ascending, without 1. */
  quantityOptions: QuantityOption[];
  /** Of the whole listing. Above 0 without a product to show, the page number is past the end: lead to the first page. */
  totalItems: number;
  totalPages: number;
  resultPage: number;
};
export type CatalogStatus = {
  /** What the controls show: already the last press while its results load. */
  filters: CatalogState;
  /** The address of the listing on the screen: it changes when the results of a press arrive, not with the press. */
  identity: string;
  pending: boolean;
};
export type CatalogCommands = {
  commit: (action: CatalogAction) => void;
  href: (action: CatalogAction) => string;
};
export const CatalogDataContext = createContext<CatalogData | null>(null);
export const CatalogStatusContext = createContext<CatalogStatus | null>(null);
export const CatalogCommandsContext = createContext<CatalogCommands | null>(
  null,
);

export function useCatalogData() {
  const value = useContext(CatalogDataContext);

  if (!value) throw new Error("CatalogProvider is required");

  return value;
}
export function useCatalogStatus() {
  const value = useContext(CatalogStatusContext);

  if (!value) throw new Error("CatalogProvider is required");

  return value;
}
export function useCatalogCommands() {
  const value = useContext(CatalogCommandsContext);

  if (!value) throw new Error("CatalogProvider is required");

  return value;
}

/** The count that the visitor plans to buy: every card then shows the price for it. No stops when no product has one. */
export function useCatalogQuantity() {
  const { quantityOptions } = useCatalogData();
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const current = reachedQuantity(quantityOptions, filters.qty);
  const stops = quantityOptions.length === 0 ? [] : [{ quantity: 1, savingPercent: 0 }, ...quantityOptions];

  return {
    choose: (quantity: number) => commit({ type: "quantity", quantity }),
    /** One piece first, then every threshold with the largest saving that it gives. */
    stops: stops.map((stop) => ({ ...stop, isCurrent: stop.quantity === current })),
  };
}
