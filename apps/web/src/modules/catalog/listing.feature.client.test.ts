import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { type ComponentProps, createElement, type ReactNode, use, useState } from "react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { CatalogProvider } from "./_listing.provider.client";
import { ListingNavigationProvider } from "./_navigation.provider.client";
import { type CatalogState, wholeShop } from "./_state.util";
import { type CatalogData, useCatalogCommands, useCatalogData, useCatalogQuantity, useCatalogStatus } from "./listing.feature.client";

const facets: AwaitedCatalogFacets = { brands: [], categories: [], hasSale: false, priceRange: null, tags: [] };

function listing(applied: CatalogState, children: ReactNode, quantityOptions: CatalogData["quantityOptions"] = []) {
  const props = { applied, facets, quantityOptions, resultPage: 3, totalItems: 90, totalPages: 4 };

  return createElement(ListingNavigationProvider, null, createElement(CatalogProvider, props as unknown as ComponentProps<typeof CatalogProvider>, children));
}

const useListing = () => ({ ...useCatalogCommands(), ...useCatalogData(), ...useCatalogStatus() });
const run = (applied: Partial<CatalogState> = {}) =>
  runFeature(useListing, { within: ({ children }) => listing({ ...wholeShop(), ...applied }, children) });

test("a filter leads to its results, which start at the first page", async () => {
  const page = await run({ category: "bags", page: 3 });

  assert.equal(page.now.identity, "/shop/c/bags/page/3");
  await page.act(({ commit }) => commit({ patch: { brand: ["nex"] }, type: "filters" }));

  assert.deepEqual(page.router, ["push /shop/results?category=bags&brand=nex"]);
  await page.close();
});

test("a link of the listing has the address that its press leads to", async () => {
  const page = await run({ category: "bags" });

  assert.equal(page.now.href({ page: 2, type: "page" }), "/shop/c/bags/page/2");
  await page.act(({ commit }) => commit({ page: 2, type: "page" }));

  assert.deepEqual(page.router, ["push /shop/c/bags/page/2"]);
  await page.close();
});

const options = [{ quantity: 6, savingPercent: 10 }, { quantity: 24, savingPercent: 30 }];

test("a count between two thresholds has the price of the lower one, and choosing one keeps the page", async () => {
  const page = await runFeature(useCatalogQuantity, {
    within: ({ children }) => listing({ ...wholeShop(), page: 2, qty: 12 }, children, options),
  });

  assert.deepEqual(page.now.stops, [
    { isCurrent: false, quantity: 1, savingPercent: 0 },
    { isCurrent: true, quantity: 6, savingPercent: 10 },
    { isCurrent: false, quantity: 24, savingPercent: 30 },
  ]);
  await page.act(({ choose }) => choose(24));

  assert.deepEqual(page.router, ["push /shop/results?page=2&qty=24"]);
  await page.close();
});

test("products without quantity prices give no count to choose", async () => {
  const page = await runFeature(useCatalogQuantity, { within: ({ children }) => listing(wholeShop(), children) });

  assert.deepEqual(page.now.stops, []);
  await page.close();
});

test("a press that changes nothing leads nowhere", async () => {
  const page = await run({ sort: "price-asc" });

  await page.act(({ commit }) => commit({ sort: "price-asc", type: "sort" }));

  assert.deepEqual(page.router, []);
  await page.close();
});

test("a second press before the answer keeps the first one, and the results of the old address stay until then", async () => {
  const addresses: string[] = [];
  let arrive: () => void = () => undefined;
  const nextPage = new Promise<void>((resolve) => (arrive = resolve));

  /** A router that waits for the next page, as the real one does. */
  function SlowRouter({ children }: { children: ReactNode }) {
    const [waitsFor, setWaitsFor] = useState<null | Promise<void>>(null);

    if (waitsFor) use(waitsFor);
    const router = {
      push: (href: string) => {
        addresses.push(href);
        setWaitsFor(nextPage);
      },
    } as unknown as AppRouterInstance;

    return createElement(AppRouterContext.Provider, { value: router }, listing(wholeShop(), children));
  }
  const page = await runFeature(useListing, { within: SlowRouter });

  await page.act(({ commit }) => commit({ patch: { inStock: true }, type: "filters" }));
  assert.equal(page.now.pending, true);
  assert.equal(page.now.filters.inStock, true);
  assert.equal(page.now.identity, "/shop");
  await page.act(({ commit }) => commit({ sort: "best-selling", type: "sort" }));

  assert.deepEqual(addresses, ["/shop/results?inStock=1", "/shop/results?inStock=1&sort=best-selling"]);
  await page.act(() => arrive());
  assert.equal(page.now.pending, false);
  await page.close();
});

test("the sort that is already on leads nowhere, also from a later page", async () => {
  const page = await run({ category: "bags", page: 3 });

  await page.act(({ commit }) => commit({ sort: "newest", type: "sort" }));

  assert.deepEqual(page.router, []);
  await page.close();
});
