import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { OrderPage } from "./_api.types";

import { useOrderList } from "./list.feature.client";

const pageOf = (page: number) => ({ items: [{ id: page * 10 }], page, totalItems: 25, totalPages: 3 }) as unknown as OrderPage;
const initial = pageOf(1);

test("another page of the orders replaces the first one", async () => {
  const page = await runFeature(() => useOrderList(initial), { answers: { "GET /orders": pageOf(2) } });

  assert.equal(page.now.result, initial);
  await page.act(({ showPage }) => showPage(2));

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/orders?page=2&pageSize=10"]]);
  assert.equal(page.now.page, 2);
  assert.deepEqual(page.now.result, pageOf(2));
  await page.close();
});

test("a page that cannot be read says why instead of an old list", async () => {
  const page = await runFeature(() => useOrderList(initial), {
    answers: { "GET /orders": refusal(400, "BAD_REQUEST", "این صفحه پیدا نشد.") },
  });

  await page.act(({ showPage }) => showPage(3));
  assert.equal(page.now.result, null);
  assert.equal(page.now.message, "این صفحه پیدا نشد.");
  await page.close();
});

test("a late answer for an earlier page does not replace the page that was asked for last", async () => {
  const answers = new Map<string, (page: OrderPage) => void>();
  const page = await runFeature(() => useOrderList(initial), {
    answers: { "GET /orders": ({ path }: { path: string }) => new Promise((resolve) => answers.set(path, resolve)) },
  });

  await page.act(({ showPage }) => showPage(2));
  await page.act(({ showPage }) => showPage(3));
  await page.act(() => answers.get("/orders?page=3&pageSize=10")?.(pageOf(3)));
  await page.act(() => answers.get("/orders?page=2&pageSize=10")?.(pageOf(2)));

  assert.equal(page.now.page, 3);
  assert.deepEqual(page.now.result, pageOf(3));
  await page.close();
});

test("only an ended session leads to the sign-in, whatever words the shop uses", async () => {
  let answer = refusal(401, "UNAUTHORIZED", "متن دیگری از فروشگاه.");
  const page = await runFeature(() => useOrderList(initial), { answers: { "GET /orders": () => answer } });

  await page.act(({ showPage }) => showPage(2));
  assert.equal(page.now.needsSignIn, true);
  answer = refusal(400, "BAD_REQUEST", "ابتدا وارد شوید.");
  await page.act(({ showPage }) => showPage(2));

  assert.equal(page.now.needsSignIn, false);
  await page.close();
});
