import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { createElement, type ReactNode } from "react";

import { type CatalogAction, wholeShop } from "./_state.util";
import { CatalogCommandsContext, CatalogStatusContext } from "./listing.feature.client";
import { useCatalogSort } from "./sort.feature.client";

async function run() {
  const asked: CatalogAction[] = [];
  const within = ({ children }: { children: ReactNode }) =>
    createElement(CatalogStatusContext, { value: { filters: { ...wholeShop(), page: 3 }, identity: "/shop/page/3", pending: false } },
      createElement(CatalogCommandsContext, { value: { commit: (action) => void asked.push(action), href: () => "/shop" } }, children));

  return { asked, page: await runFeature(useCatalogSort, { within }) };
}

test("a chosen order is applied when the sheet is gone, and only once", async () => {
  const { asked, page } = await run();

  assert.equal(page.now.value, "newest");
  await page.act(({ choose }) => choose("price-asc"));
  assert.equal(page.now.value, "price-asc");
  assert.deepEqual(asked, []);
  await page.act(({ apply }) => apply());
  await page.act(({ apply }) => apply());

  assert.deepEqual(asked, [{ sort: "price-asc", type: "sort" }]);
  await page.close();
});

test("an order that was only looked at with the arrow keys is not applied", async () => {
  const { asked, page } = await run();

  await page.act(({ move }) => move("best-selling"));
  assert.equal(page.now.value, "best-selling");
  await page.act(({ apply }) => apply());

  assert.deepEqual(asked, []);
  await page.close();
});

test("choosing the order of the page again keeps the visitor on their page", async () => {
  const { asked, page } = await run();

  await page.act(({ choose }) => choose("newest"));
  await page.act(({ apply }) => apply());

  assert.deepEqual(asked, []);
  await page.close();
});
