import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { type ComponentProps, createElement, type ReactNode } from "react";

import { CatalogFilterDraftProvider, useCatalogDraft } from "./_filter-draft.provider.client";
import { type CatalogAction, wholeShop } from "./_state.util";
import { CatalogCommandsContext, CatalogStatusContext } from "./listing.feature.client";

async function run() {
  const asked: CatalogAction[] = [];
  const within = ({ children }: { children: ReactNode }) =>
    createElement(CatalogStatusContext, { value: { filters: { ...wholeShop(), brand: ["nex"] }, identity: "/shop", pending: false } },
      createElement(CatalogCommandsContext, { value: { commit: (action) => void asked.push(action), href: () => "/shop" } },
        createElement(CatalogFilterDraftProvider, { resetOnNavigation: false, scope: "all" } as ComponentProps<typeof CatalogFilterDraftProvider>, children)));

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
