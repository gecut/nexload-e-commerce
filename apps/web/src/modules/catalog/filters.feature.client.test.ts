import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { act, createElement, type ReactNode } from "react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { type CatalogAction, type CatalogState, wholeShop } from "./_state.util";
import { useCatalogFilters } from "./filters.feature.client";
import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./listing.feature.client";

const facets: AwaitedCatalogFacets = { brands: [], categories: [], hasSale: false, priceRange: null, tags: [] };

/** The panel beside a listing with these filters, and every change that it asks for. */
async function run(applied: Partial<CatalogState> = {}, hasSale = false) {
  const asked: CatalogAction[] = [];
  const within = ({ children }: { children: ReactNode }) =>
    createElement(CatalogDataContext, { value: { facets: { ...facets, hasSale }, quantityOptions: [], resultPage: 1, totalItems: 0, totalPages: 1 } },
      createElement(CatalogStatusContext, { value: { filters: { ...wholeShop(), ...applied }, identity: "/shop", pending: false } },
        createElement(CatalogCommandsContext, { value: { commit: (action) => void asked.push(action), href: () => "/shop" } }, children)));

  return { asked, page: await runFeature(useCatalogFilters, { within }) };
}

const afterThePause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 450)));

test("a price shows while it is dragged and is applied once, when the visitor stops", async () => {
  const { asked, page } = await run({ min: 50_000 });

  await page.act(({ changePrice }) => changePrice({ max: 400_000, min: 50_000 }));
  await page.act(({ changePrice }) => changePrice({ max: 300_000, min: 50_000 }));
  assert.deepEqual(page.now.price, { max: 300_000, min: 50_000 });
  assert.deepEqual(asked, []);
  await afterThePause();

  assert.deepEqual(asked, [{ patch: { max: 300_000, min: 50_000 }, type: "filters" }]);
  // From here on the address says what is applied, and here it still has the price of before.
  assert.deepEqual(page.now.price, { max: null, min: 50_000 });
  await page.close();
});

test("clearing the filters also drops a price that was not applied yet", async () => {
  const { asked, page } = await run({ tag: ["summer"] });

  assert.equal(page.now.hasActiveFilters, true);
  await page.act(({ changePrice }) => changePrice({ max: 300_000, min: null }));
  await page.act(({ reset }) => reset());
  assert.deepEqual(page.now.price, { max: null, min: null });
  await afterThePause();

  assert.deepEqual(asked, [{ type: "reset" }]);
  await page.close();
});

test("a choice is applied at once and touches no other filter", async () => {
  const { asked, page } = await run();

  assert.equal(page.now.hasActiveFilters, false);
  await page.act(({ change }) => change({ category: "bags" }));

  assert.deepEqual(asked, [{ patch: { category: "bags" }, type: "filters" }]);
  await page.close();
});

test("the sale filter is offered during a sale, and stays while it is on, so it can be taken off", async () => {
  for (const [onSale, hasSale, offered] of [[false, false, false], [false, true, true], [true, false, true]] as const) {
    const { page } = await run({ onSale }, hasSale);

    assert.equal(page.now.offersSale, offered);
    await page.close();
  }
});
