import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { createElement, type ReactNode } from "react";

import { type CatalogAction, wholeShop } from "./_state.util";
import { CatalogCommandsContext, CatalogStatusContext } from "./listing.feature.client";
import { useCatalogSearch } from "./search.feature.client";

async function run(q: string) {
  const asked: CatalogAction[] = [];
  const within = ({ children }: { children: ReactNode }) =>
    createElement(CatalogStatusContext, { value: { filters: { ...wholeShop(), q }, identity: "/shop", pending: false } },
      createElement(CatalogCommandsContext, { value: { commit: (action) => void asked.push(action), href: () => "/shop" } }, children));

  return { asked, page: await runFeature(useCatalogSearch, { within }) };
}

test("a search is sent without the spaces around it, and not while the visitor types", async () => {
  const { asked, page } = await run("");

  await page.act(({ setQuery }) => setQuery("  کلاه "));
  assert.equal(page.now.query, "  کلاه ");
  assert.deepEqual(asked, []);
  await page.act(({ query, submit }) => submit(query));

  assert.deepEqual(asked, [{ query: "کلاه", type: "search" }]);
  await page.close();
});

test("the text of the results on the page is not searched again", async () => {
  const { asked, page } = await run("کلاه");

  assert.equal(page.now.query, "کلاه");
  await page.act(({ submit }) => submit("کلاه "));

  assert.deepEqual(asked, []);
  await page.close();
});

test("clearing takes the search off, and only empties the field when there was none", async () => {
  const searched = await run("کلاه");

  await searched.page.act(({ clear }) => clear());
  assert.equal(searched.page.now.query, "");
  assert.deepEqual(searched.asked, [{ query: "", type: "search" }]);
  await searched.page.close();

  const typed = await run("");

  await typed.page.act(({ setQuery }) => setQuery("کیف"));
  await typed.page.act(({ clear }) => clear());
  assert.equal(typed.page.now.query, "");
  assert.deepEqual(typed.asked, []);
  await typed.page.close();
});
