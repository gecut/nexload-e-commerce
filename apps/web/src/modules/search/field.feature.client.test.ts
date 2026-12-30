import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { act } from "react";

import { useSearchField } from "./field.feature.client";

const listing = (...titles: string[]) => ({ items: titles.map((title, index) => ({ id: index + 1, title })), page: 1, totalItems: titles.length, totalPages: 1 });

const run = (answers: Record<string, unknown>, initialQuery?: string) =>
  runFeature(() => useSearchField({ initialQuery, pageSize: 6 }), { answers });
/** The text of the plain field is searched like typed text; these tests look at something else. */
const runWith = (initialQuery: string) => run({ "GET /catalog/products": listing() }, initialQuery);

const searched = (path = "") => Object.fromEntries(new URL(path, "http://shop.test").searchParams);

/** The shop is asked after a pause of 180 ms in the typing. */
const pause = (milliseconds = 250) => act(() => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

test("typing asks the shop once, for the text after the last key", async () => {
  const page = await run({ "GET /catalog/products": listing("کلاه لبه‌دار") });

  await page.act(({ setQuery }) => setQuery("کلا"));
  await page.act(({ setQuery }) => setQuery("کلاه"));
  await pause();

  assert.equal(page.calls.length, 1);
  assert.deepEqual(searched(page.calls[0]?.path), { page: "1", pageSize: "6", query: "کلاه" });
  assert.deepEqual(page.now.suggestions, { items: [{ id: 1, title: "کلاه لبه‌دار" }], query: "کلاه", status: "ready", total: 1 });

  // The answer is kept, so the same text shows it again without a call.
  await page.act(({ setQuery }) => setQuery(""));
  assert.deepEqual(page.now.suggestions, { status: "idle" });
  await page.act(({ setQuery }) => setQuery("کلاه"));
  assert.equal(page.now.suggestions.status, "ready");
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a late answer for an older text does not replace the suggestions of the newer one", async () => {
  let answerLate = () => {};
  const late = new Promise((resolve) => {
    answerLate = () => resolve(listing("شال"));
  });
  const page = await run({
    "GET /catalog/products": ({ path }: { path: string }) => (searched(path).query === "شال گرم" ? listing("شال گرم") : late),
  });

  await page.act(({ setQuery }) => setQuery("شال"));
  await pause();
  await page.act(({ setQuery }) => setQuery("شال گرم"));
  await pause();
  assert.equal(page.calls.length, 2);
  await page.act(() => answerLate());

  assert.deepEqual(page.now.suggestions, { items: [{ id: 1, title: "شال گرم" }], query: "شال گرم", status: "ready", total: 1 });
  await page.close();
});

test("a slow shop is told as loading, and a refusal as an error of that text", async () => {
  let refuse = () => {};
  const refused = new Promise((resolve) => {
    refuse = () => resolve(refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد."));
  });
  const page = await run({ "GET /catalog/products": () => refused });

  await page.act(({ setQuery }) => setQuery("دستکش"));
  await pause(550);
  assert.deepEqual(page.now.suggestions, { previous: [], previousQuery: null, previousTotal: 0, status: "loading" });
  await page.act(() => refuse());

  assert.deepEqual(page.now.suggestions, { query: "دستکش", status: "error" });
  await page.close();
});

test("sending the search opens all its results and remembers it", async () => {
  const page = await runWith(" کیف چرم ");

  assert.equal(page.now.query, " کیف چرم ");
  await page.act(({ submit }) => submit());
  await page.act(({ recent }) => recent.read());

  assert.deepEqual(page.router, ["push /shop/results?q=%DA%A9%DB%8C%D9%81+%DA%86%D8%B1%D9%85"]);
  assert.deepEqual(page.now.recent.terms, ["کیف چرم"]);
  await page.close();
});

test("sending an empty search opens the shop and remembers nothing", async () => {
  const page = await runWith("  ");

  await page.act(({ submit }) => submit());
  await page.act(({ recent }) => recent.read());

  assert.deepEqual(page.router, ["push /shop"]);
  assert.deepEqual(page.now.recent.terms, []);
  await page.close();
});

test("a chosen suggestion remembers the text that found it, and the visitor can forget all of them", async () => {
  const page = await runWith("جوراب");

  await page.act(({ chooseSuggestion }) => chooseSuggestion());
  await page.act(({ recent }) => recent.read());
  assert.deepEqual(page.now.recent.terms, ["جوراب"]);
  // The link of the suggestion opens the product.
  assert.deepEqual(page.router, []);

  await page.act(({ recent }) => recent.clear());
  assert.deepEqual(page.now.recent.terms, []);
  await page.act(({ recent }) => recent.read());
  assert.deepEqual(page.now.recent.terms, []);
  await page.close();
});
