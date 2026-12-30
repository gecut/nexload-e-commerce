import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { type ComponentProps, createElement, type ReactNode } from "react";

import { CatalogFilterDraftProvider, useCatalogDraft } from "./_filter-draft.provider.client";
import { type CatalogAction, wholeShop } from "./_state.util";
import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./listing.feature.client";

const facets = { brands: [], categories: [], hasSale: false, priceRange: null, tags: [] };

async function run(onSale = false) {
  const asked: CatalogAction[] = [];
  const within = ({ children }: { children: ReactNode }) =>
    createElement(CatalogDataContext, { value: { facets, quantityOptions: [], resultPage: 1, totalItems: 0, totalPages: 1 } },
      createElement(CatalogStatusContext, { value: { filters: { ...wholeShop(), brand: ["nex"], onSale }, identity: "/shop", pending: false } },
        createElement(CatalogCommandsContext, { value: { commit: (action) => void asked.push(action), href: () => "/shop" } },
          createElement(CatalogFilterDraftProvider, { resetOnNavigation: false, scope: "all" } as ComponentProps<typeof CatalogFilterDraftProvider>, children))));

  return { asked, page: await runFeature(useCatalogDraft, { within }) };
}

test("choices in the sheet stay a draft until they are applied together", async () => {
  const { asked, page } = await run();

  await page.act(({ update }) => update({ category: "bags" }));
  await page.act(({ update }) => update({ max: 300_000 }));
  assert.deepEqual(asked, []);
  await page.act(({ apply }) => apply());

  assert.deepEqual(asked, [{
    patch: { brand: ["nex"], category: "bags", inStock: false, max: 300_000, min: null, onSale: false, tag: [] },
    type: "filters",
  }]);
  await page.close();
});

test("clearing the sheet empties the draft and applies nothing yet", async () => {
  const { asked, page } = await run();

  await page.act(({ clear }) => clear());

  assert.deepEqual(page.now.draft.brand, []);
  assert.deepEqual(asked, []);
  await page.close();
});

test("after the last sale the sheet still offers the sale filter while it is chosen", async () => {
  const { page } = await run(true);

  assert.equal(page.now.offersSale, true);
  await page.act(({ update }) => update({ onSale: false }));
  assert.equal(page.now.offersSale, false);
  await page.close();
});
